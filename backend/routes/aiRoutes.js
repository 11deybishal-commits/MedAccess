import express from 'express';
import multer from 'multer';
import path from 'path';
import {
  diagnoseSymptoms,
  analyzeReportFile,
  chatWithAI,
  getAiStatus,
  getClinicalSymptoms,
  getMedicalFieldInfo,
  getBenchmarks,
  computeRiskScore,
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and PDFs are supported!'));
    }
  },
});

router.get('/status', getAiStatus);
router.get('/benchmarks', getBenchmarks);
router.get('/symptoms', getClinicalSymptoms);
router.post('/risk-score', computeRiskScore);
router.post('/medical-info', getMedicalFieldInfo);
router.post('/diagnose', protect, diagnoseSymptoms);
router.post('/analyze-report', protect, upload.single('file'), analyzeReportFile);
router.post('/chat', chatWithAI);

export default router;
