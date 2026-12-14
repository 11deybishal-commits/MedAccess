import axios from 'axios';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../middleware/errorHandler.js';
import Pharmacy from '../models/Pharmacy.js';
import Medicine from '../models/Medicine.js';
import {
  fetchNearbyOsmFacilities,
  calculateDistanceKm,
} from '../services/osmService.js';

// ──── Pharmacy Auth Routes ────
export const registerPharmacy = asyncHandler(async (req, res) => {
  const { pharmacyName, email, password, phone, address, city, walletAddress } = req.body;

  if (!pharmacyName || !email || !password || !phone) {
    return res.status(400).json({ message: 'Please fill all required fields' });
  }

  const existingPharmacy = await Pharmacy.findOne({ email: email.toLowerCase() });
  if (existingPharmacy) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const pharmacy = new Pharmacy({
    pharmacyName,
    email: email.toLowerCase(),
    password: hashedPassword,
    phone,
    address,
    city,
    walletAddress,
  });

  await pharmacy.save();

  res.status(201).json({
    success: true,
    message: 'Pharmacy registered successfully',
    pharmacyId: pharmacy._id,
  });
});

export const loginPharmacy = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const pharmacy = await Pharmacy.findOne({ email: email.toLowerCase() });
  if (!pharmacy) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const isPasswordValid = await bcrypt.compare(password, pharmacy.password);
  if (!isPasswordValid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable must be configured.');
  }
  const token = jwt.sign(
    { pharmacyId: pharmacy._id, email: pharmacy.email },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  res.json({
    success: true,
    token,
    pharmacyId: pharmacy._id,
    pharmacyName: pharmacy.pharmacyName,
    message: 'Login successful',
  });
});

// ──── Medicine Management Routes ────
export const addMedicine = asyncHandler(async (req, res) => {
  const { pharmacyId, name, dosage, quantity, price, description, manufacturer, expiryDate, batchNumber } = req.body;

  if (!pharmacyId || !name || !price) {
    return res.status(400).json({ message: 'Please fill required fields' });
  }

  const medicine = new Medicine({
    pharmacyId,
    name,
    dosage,
    quantity: quantity || 0,
    price,
    description,
    manufacturer,
    expiryDate,
    batchNumber,
  });

  await medicine.save();

  res.status(201).json({
    success: true,
    message: 'Medicine added successfully',
    medicine,
  });
});

export const getMedicines = asyncHandler(async (req, res) => {
  const { pharmacyId } = req.params;

  const medicines = await Medicine.find({ pharmacyId });

  res.json({
    success: true,
    medicines,
  });
});

export const updateMedicine = asyncHandler(async (req, res) => {
  const { medicineId } = req.params;
  const { quantity, price, ...rest } = req.body;

  const medicine = await Medicine.findByIdAndUpdate(
    medicineId,
    { quantity, price, ...rest },
    { new: true }
  );

  if (!medicine) {
    return res.status(404).json({ message: 'Medicine not found' });
  }

  res.json({
    success: true,
    message: 'Medicine updated successfully',
    medicine,
  });
});

export const deleteMedicine = asyncHandler(async (req, res) => {
  const { medicineId } = req.params;

  const medicine = await Medicine.findByIdAndDelete(medicineId);

  if (!medicine) {
    return res.status(404).json({ message: 'Medicine not found' });
  }

  res.json({
    success: true,
    message: 'Medicine deleted successfully',
  });
});

// ──── Price Comparison with Gemini AI ────
export const getPriceComparison = asyncHandler(async (req, res) => {
  const { medicineName, pharmacyName } = req.body;

  if (!medicineName) {
    return res.status(400).json({ message: 'Medicine name is required' });
  }

  try {
    // Fetch all medicines with the same name from all pharmacies
    const allMedicines = await Medicine.find({ name: new RegExp(medicineName, 'i') }).populate('pharmacyId');

    // Get current pharmacy's medicine price
    const currentMedicine = allMedicines.find(m => m.pharmacyId.pharmacyName === pharmacyName);
    const currentPrice = currentMedicine?.price || 0;

    // Create shop data for comparison
    const shops = allMedicines.map(med => ({
      shopName: med.pharmacyId.pharmacyName,
      location: med.pharmacyId.city || 'Unknown',
      price: med.price,
      stock: med.quantity,
    }));

    // Prepare Gemini API prompt
    const prompt = `
As a pharmaceutical price analysis AI, analyze the following medicine prices:

Medicine: ${medicineName}
Current pharmacy: ${pharmacyName}
Prices from different pharmacies:
${shops.map(s => `- ${s.shopName}: $${s.price} (Stock: ${s.stock || 'Available'})`).join('\n')}

Provide a brief analysis (2-3 sentences) on:
1. Whether the current pharmacy's price is competitive
2. Market average price range
3. Recommendation for the pharmacy

Format your response as a brief, actionable insight.
    `.trim();

    const activeGeminiKey = req.headers['x-gemini-api-key'] || process.env.GEMINI_API_KEY;
    if (!activeGeminiKey) {
      throw new Error('GEMINI_API_KEY not configured');
    }

    // Call Gemini API (modern gemini-2.5-flash)
    const geminiResponse = await axios.post(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        contents: [{
          parts: [{
            text: prompt,
          }],
        }],
      },
      {
        params: { key: activeGeminiKey },
        headers: { 'Content-Type': 'application/json' },
      }
    );

    let analysis =
      geminiResponse.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      `Market analysis shows ${shops.length} pharmacies selling this medicine. Average price: $${(
        shops.reduce((sum, s) => sum + s.price, 0) / shops.length
      ).toFixed(2)}. Your price is ${currentPrice > 0 ? (currentPrice > (shops.reduce((sum, s) => sum + s.price, 0) / shops.length) ? 'above' : 'below') : 'not set'} market average.`;

    res.json({
      success: true,
      medicineName,
      comparison: {
        medicineName,
        shops: shops.sort((a, b) => a.price - b.price), // Sort by price
        analysis,
        marketAverage: (shops.reduce((sum, s) => sum + s.price, 0) / shops.length).toFixed(2),
        currentPrice: currentPrice.toFixed(2),
      },
    });
  } catch (error) {
    console.error('Gemini API Error:', error.response?.data || error.message);

    // Fallback analysis if Gemini fails
    const medicines = await Medicine.find({ name: new RegExp(medicineName, 'i') }).populate('pharmacyId');
    const shops = medicines.map(med => ({
      shopName: med.pharmacyId.pharmacyName,
      location: med.pharmacyId.city || 'Unknown',
      price: med.price,
      stock: med.quantity,
    }));

    const average = shops.length > 0 ? (shops.reduce((sum, s) => sum + s.price, 0) / shops.length).toFixed(2) : 0;

    res.json({
      success: true,
      medicineName,
      comparison: {
        medicineName,
        shops: shops.sort((a, b) => a.price - b.price),
        analysis: `Market analysis shows ${shops.length} pharmacies selling ${medicineName}. Average market price: $${average}. Check your pricing strategy for competitiveness.`,
        marketAverage: average,
      },
    });
  }
});

// ──── Real OpenStreetMap Pharmacy & Emergency Lookup ────
export const getNearbyPharmacies = asyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 5000 } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({ success: false, message: 'Latitude and longitude are required' });
  }

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const r = parseInt(radius, 10) || 5000;

  try {
    const pharmacies = await fetchNearbyOsmFacilities(lat, lng, r, 'pharmacy');
    return res.status(200).json({
      success: true,
      pharmacies: pharmacies.map((p) => ({
        ...p,
        distanceKm: p.distanceKm ?? calculateDistanceKm(lat, lng, p.lat, p.lng),
      })),
      count: pharmacies.length,
      source: 'OpenStreetMap Live (Overpass API)',
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('[PHARMACY] Overpass unavailable:', error.message);
    return res.status(200).json({
      success: true,
      pharmacies: [],
      count: 0,
      source: 'Overpass Temporarily Unreachable',
      degraded: true,
    });
  }
});

export const getNearbyEmergencyServices = asyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 5000, type = 'police' } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({ success: false, message: 'Latitude and longitude are required' });
  }

  const kindMap = {
    police: 'police',
    fire: 'fire_station',
    ambulance: 'ambulance',
    blood_bank: 'blood_bank',
  };
  const kind = kindMap[type] || 'hospital';

  try {
    const services = await fetchNearbyOsmFacilities(latitude, longitude, radius, kind);
    return res.status(200).json({
      success: true,
      services,
      count: services.length,
      source: 'OpenStreetMap Live (Overpass API)',
    });
  } catch (error) {
    console.warn('[EMERGENCY] Overpass unavailable:', error.message);
    return res.status(200).json({
      success: true,
      services: [],
      count: 0,
      source: 'Overpass Temporarily Unreachable',
      degraded: true,
    });
  }
});
