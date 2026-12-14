import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// In-memory store strictly used when MongoDB is not connected locally
const memoryUsers = new Map();

const generateToken = (id, role) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in backend/.env');
  }
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

const isMongoReady = () => mongoose.connection.readyState === 1;

const sanitizeUser = (u) => ({
  id: u._id ? String(u._id) : u.id,
  name: u.name,
  email: u.email,
  role: u.role || 'user',
  phone: u.phone || '',
  city: u.city || '',
  bloodGroup: u.bloodGroup || '',
  isDonor: Boolean(u.isDonor),
  hospitalName: u.hospitalName || '',
  hospitalAddress: u.hospitalAddress || '',
  hospitalPhone: u.hospitalPhone || '',
  hospitalSpecialties: u.hospitalSpecialties || [],
  hospitalLat: u.hospitalLat ?? null,
  hospitalLng: u.hospitalLng ?? null,
  totalBeds: u.totalBeds || 0,
  availableBeds: u.availableBeds || 0,
  rating: u.rating || 4.5,
  isVerified: Boolean(u.isVerified),
  authProvider: u.authProvider || 'local',
});

// ─── Regular Registration ────────────────────────────────────────────────────
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, city, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  }
  const normEmail = email.toLowerCase().trim();

  if (isMongoReady()) {
    let user = await User.findOne({ email: normEmail });
    if (user) return res.status(400).json({ success: false, message: 'User already exists' });
    user = new User({ name, email: normEmail, password, city: city || '', phone: phone || '' });
    await user.save();
    const token = generateToken(user._id, user.role);
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: sanitizeUser(user),
      storage: 'mongodb',
    });
  }

  if (memoryUsers.has(normEmail)) {
    return res.status(400).json({ success: false, message: 'User already exists' });
  }
  const hash = await bcryptjs.hash(password, 10);
  const newUser = {
    id: `usr-${Date.now()}`,
    name,
    email: normEmail,
    passwordHash: hash,
    role: 'user',
    city: city || '',
    phone: phone || '',
    authProvider: 'local',
  };
  memoryUsers.set(normEmail, newUser);
  const token = generateToken(newUser.id, newUser.role);
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: sanitizeUser(newUser),
    storage: 'in-memory',
  });
});

// ─── Hospital Admin Registration ─────────────────────────────────────────────
export const registerHospital = asyncHandler(async (req, res) => {
  const {
    name, email, password, phone,
    hospitalName, hospitalAddress, hospitalPhone, hospitalDescription,
    hospitalSpecialties, registrationNumber, totalBeds, availableBeds,
    hospitalLat, hospitalLng,
  } = req.body;

  if (!name || !email || !password || !hospitalName || !hospitalAddress) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, password, hospital name and address are required',
    });
  }
  const normEmail = email.toLowerCase().trim();

  if (isMongoReady()) {
    let user = await User.findOne({ email: normEmail });
    if (user) return res.status(400).json({ success: false, message: 'Email already registered' });
    user = new User({
      name, email: normEmail, password, phone: phone || '', role: 'hospital_admin',
      hospitalName, hospitalAddress, hospitalPhone: hospitalPhone || phone || '',
      hospitalDescription: hospitalDescription || '', hospitalSpecialties: hospitalSpecialties || [],
      registrationNumber: registrationNumber || '', totalBeds: totalBeds || 0,
      availableBeds: availableBeds || 0, hospitalLat: hospitalLat || null, hospitalLng: hospitalLng || null,
      isVerified: false, isActiveHospital: true,
    });
    await user.save();
    const token = generateToken(user._id, user.role);
    return res.status(201).json({
      success: true, message: 'Hospital registered successfully', token, user: sanitizeUser(user),
    });
  }

  if (memoryUsers.has(normEmail)) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }
  const hash = await bcryptjs.hash(password, 10);
  const newUser = {
    id: `hosp-${Date.now()}`, name, email: normEmail, passwordHash: hash, phone: phone || '',
    role: 'hospital_admin', hospitalName, hospitalAddress, hospitalPhone: hospitalPhone || phone || '',
    hospitalSpecialties: hospitalSpecialties || [], totalBeds: totalBeds || 0,
    availableBeds: availableBeds || 0, hospitalLat, hospitalLng, isVerified: false,
  };
  memoryUsers.set(normEmail, newUser);
  const token = generateToken(newUser.id, newUser.role);
  res.status(201).json({
    success: true, message: 'Hospital registered successfully', token, user: sanitizeUser(newUser), storage: 'in-memory',
  });
});

// ─── Login ───────────────────────────────────────────────────────────────────
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }
  const normEmail = email.toLowerCase().trim();

  if (isMongoReady()) {
    const user = await User.findOne({ email: normEmail });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const token = generateToken(user._id, user.role);
    return res.status(200).json({
      success: true, message: 'Logged in successfully', token, user: sanitizeUser(user), storage: 'mongodb',
    });
  }

  const memUser = memoryUsers.get(normEmail);
  if (!memUser || !(await bcryptjs.compare(password, memUser.passwordHash))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  const token = generateToken(memUser.id, memUser.role);
  res.status(200).json({
    success: true, message: 'Logged in successfully', token, user: sanitizeUser(memUser), storage: 'in-memory',
  });
});

// ─── Google OAuth Token Verification (GIS ID Token) ──────────────────────────
export const googleOAuthLogin = asyncHandler(async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ success: false, message: 'Google ID token (credential) is required' });
  }
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(501).json({
      success: false,
      message: 'GOOGLE_CLIENT_ID is not configured in backend/.env. Set GOOGLE_CLIENT_ID (and VITE_GOOGLE_CLIENT_ID) to enable Google OAuth.',
    });
  }

  // Verify token directly against Google tokeninfo endpoint
  const verifyRes = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
    params: { id_token: credential },
    timeout: 8000,
  });
  const payload = verifyRes.data;
  if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
    return res.status(401).json({ success: false, message: 'Google token audience mismatch' });
  }
  const normEmail = String(payload.email).toLowerCase();

  if (isMongoReady()) {
    let user = await User.findOne({ email: normEmail });
    if (!user) {
      user = new User({
        name: payload.name || normEmail.split('@')[0],
        email: normEmail,
        password: `${Date.now()}-${Math.random().toString(36)}`,
        role: 'user',
      });
      await user.save();
    }
    const token = generateToken(user._id, user.role);
    return res.status(200).json({ success: true, token, user: sanitizeUser(user) });
  }

  let memUser = memoryUsers.get(normEmail);
  if (!memUser) {
    memUser = {
      id: `google-${payload.sub}`,
      name: payload.name || normEmail.split('@')[0],
      email: normEmail,
      role: 'user',
      authProvider: 'google',
    };
    memoryUsers.set(normEmail, memUser);
  }
  const token = generateToken(memUser.id, memUser.role);
  res.status(200).json({ success: true, token, user: sanitizeUser(memUser) });
});

// ─── Get Profile ─────────────────────────────────────────────────────────────
export const getProfile = asyncHandler(async (req, res) => {
  if (isMongoReady()) {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.status(200).json({ success: true, user: sanitizeUser(user) });
  }

  const found = Array.from(memoryUsers.values()).find((u) => u.id === req.user.id);
  if (!found) return res.status(404).json({ success: false, message: 'User not found' });
  res.status(200).json({ success: true, user: sanitizeUser(found) });
});

// ─── Update Profile ──────────────────────────────────────────────────────────
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, city, bloodGroup } = req.body;
  if (isMongoReady()) {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          ...(name && { name }),
          ...(phone && { phone }),
          ...(city && { city }),
          ...(bloodGroup && { bloodGroup }),
        },
      },
      { new: true, runValidators: true }
    );
    return res.status(200).json({ success: true, message: 'Profile updated successfully', user: sanitizeUser(user) });
  }

  const found = Array.from(memoryUsers.values()).find((u) => u.id === req.user.id);
  if (!found) return res.status(404).json({ success: false, message: 'User not found' });
  if (name) found.name = name;
  if (phone) found.phone = phone;
  if (city) found.city = city;
  if (bloodGroup) found.bloodGroup = bloodGroup;
  res.status(200).json({ success: true, message: 'Profile updated successfully', user: sanitizeUser(found) });
});

export const getRegisteredHospitals = asyncHandler(async (req, res) => {
  if (isMongoReady()) {
    const hospitals = await User.find({ role: 'hospital_admin', isActiveHospital: true }).select(
      'hospitalName hospitalAddress hospitalPhone hospitalSpecialties hospitalLat hospitalLng totalBeds availableBeds rating isVerified hospitalDescription createdAt'
    );
    return res.status(200).json({ success: true, hospitals });
  }
  const hospitals = Array.from(memoryUsers.values())
    .filter((u) => u.role === 'hospital_admin')
    .map(sanitizeUser);
  res.status(200).json({ success: true, hospitals });
});
