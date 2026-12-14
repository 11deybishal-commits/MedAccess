import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';
import Report from '../models/Report.js';
import Diagnosis from '../models/Diagnosis.js';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

const buildAiHeaders = (req) => {
  const headers = {};
  const geminiKey = req.headers['x-gemini-api-key'];
  if (geminiKey) {
    headers['x-gemini-api-key'] = geminiKey;
  }
  return headers;
};

// @desc    Get AI service status & model stats
// @route   GET /api/ai/status
// @access  Public
export const getAiStatus = async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/`);
    res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    res.status(200).json({
      success: false,
      data: { status: 'offline', model_loaded: false, gemini_configured: false },
    });
  }
};

// @desc    Get ML architecture benchmark metrics
// @route   GET /api/ai/benchmarks
// @access  Public
export const getBenchmarks = async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/benchmarks`);
    res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    res.status(503).json({ success: false, message: 'Benchmarks unavailable.' });
  }
};

// @desc    Compute real ML vital-sign risk stratification score
// @route   POST /api/ai/risk-score
// @access  Public
export const computeRiskScore = async (req, res) => {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/risk-score`, req.body);
    res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    res.status(503).json({ success: false, message: 'Risk scoring ML engine unavailable.' });
  }
};

// @desc    Get supported clinical symptoms list
// @route   GET /api/ai/symptoms
// @access  Public
export const getClinicalSymptoms = async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/symptoms`);
    res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Unable to fetch symptoms list from AI engine.',
    });
  }
};

// @desc    Get deep medical field info for organs, nerves, or diseases
// @route   POST /api/ai/medical-info
// @access  Public
export const getMedicalFieldInfo = async (req, res) => {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/medical-info`, req.body, {
      headers: buildAiHeaders(req),
    });
    res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    console.error('Medical Info AI Error:', error.message);
    res.status(error.response?.status || 503).json({
      success: false,
      message: 'AI clinical reference service unavailable.',
    });
  }
};

// @desc    Diagnose possible diseases based on symptoms
// @route   POST /api/ai/diagnose
// @access  Private
export const diagnoseSymptoms = async (req, res) => {
  try {
    const { symptoms } = req.body;

    if (!symptoms || !Array.isArray(symptoms)) {
      return res.status(400).json({ success: false, message: 'Symptoms must be an array of strings.' });
    }

    const response = await axios.post(
      `${AI_SERVICE_URL}/predict`,
      { symptoms },
      { headers: buildAiHeaders(req) }
    );

    let diagnosisId = null;
    try {
      if (req.user?.id && String(req.user.id).match(/^[a-f\d]{24}$/i)) {
        const newDiagnosis = new Diagnosis({
          user: req.user.id,
          symptoms,
          predictions: response.data.predictions || [],
          primaryPrediction: response.data.primary_prediction || 'Unknown',
          disclaimer: response.data.disclaimer,
        });
        await newDiagnosis.save();
        diagnosisId = newDiagnosis._id;
      }
    } catch (dbErr) {
      console.warn('[AI] Diagnosis history save skipped (DB offline):', dbErr.message);
    }

    res.status(200).json({
      success: true,
      data: response.data,
      diagnosisId,
      disclaimer: 'This is not a medical diagnosis. Consult a licensed doctor before taking any medication.',
    });
  } catch (error) {
    if (error.response) {
      console.error(`AI Service Error (${error.response.status}):`, error.response.data);
      return res.status(error.response.status).json({
        success: false,
        message: error.response.data.detail || 'The AI service returned an error.',
        error: error.message,
      });
    } else {
      console.error('AI Service Connection Error:', error.message);
      return res.status(503).json({
        success: false,
        message: 'The AI service is currently unavailable. Please ensure it is running on port 8000.',
        error: error.message,
      });
    }
  }
};

// @desc    Analyze a medical report file using OCR and Gemini
// @route   POST /api/ai/analyze-report
// @access  Private
export const analyzeReportFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const formData = new FormData();
    formData.append('file', fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const response = await axios.post(`${AI_SERVICE_URL}/analyze-report`, formData, {
      headers: {
        ...formData.getHeaders(),
        ...buildAiHeaders(req),
      },
    });

    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(200).json({
      success: true,
      data: response.data,
      disclaimer: 'This is not a medical diagnosis. Consult a licensed doctor before taking any medication.',
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    console.error('AI Service Error (Report):', error.message);
    res.status(error.response?.status || 500).json({
      success: false,
      message: 'Failed to process report. Ensure the Python service is running and Gemini key is set.',
      error: error.message,
    });
  }
};

// @desc    Analyze an existing report by ID
// @route   POST /api/reports/:id/analyze
// @access  Private
export const analyzeReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    res.status(200).json({
      success: true,
      message: 'Report queued for clinical analysis.',
      data: report,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Chat with AI medical assistant
// @route   POST /api/ai/chat
// @access  Public or Private
export const chatWithAI = async (req, res) => {
  try {
    const { message, context } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const response = await axios.post(
      `${AI_SERVICE_URL}/chat`,
      { message, context },
      { headers: buildAiHeaders(req) }
    );

    res.status(200).json({
      success: true,
      response: response.data.response,
      gemini_active: response.data.gemini_active,
    });
  } catch (error) {
    console.error('AI Chat Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to communicate with AI chat service.',
      error: error.message,
    });
  }
};
