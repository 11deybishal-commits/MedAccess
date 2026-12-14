import express from 'express';
import {
  getNearbyHospitals,
  getHospitalDetails,
  searchHospitals,
  geocodePlace,
  getRoadRoute,
  updateHospitalAvailability,
  streamHospitalUpdates,
} from '../controllers/hospitalController.js';

const router = express.Router();

router.get('/nearby', getNearbyHospitals);
router.get('/search', searchHospitals);
router.get('/geocode', geocodePlace);
router.get('/route', getRoadRoute);
router.get('/stream', streamHospitalUpdates);
router.put('/:id/availability', updateHospitalAvailability);
router.get('/details/:placeId', getHospitalDetails);

export default router;
