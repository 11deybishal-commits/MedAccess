import express from 'express';
import {
  registerAmbulance,
  updateAmbulanceLocation,
  updateAmbulanceStatus,
  getNearbyAmbulances,
  trackAmbulance,
  callAmbulance,
  getAllAmbulances,
  dispatchAmbulance,
  streamAmbulanceUpdates,
} from '../controllers/ambulanceController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/nearby', getNearbyAmbulances);
router.get('/stream', streamAmbulanceUpdates);
router.post('/dispatch', dispatchAmbulance);
router.post('/register', authenticateToken, registerAmbulance);
router.put('/:ambulanceId/location', updateAmbulanceLocation);
router.put('/:ambulanceId/status', updateAmbulanceStatus);
router.get('/:ambulanceId/track', trackAmbulance);
router.post('/:ambulanceId/call', callAmbulance);
router.get('/', getAllAmbulances);

export default router;
