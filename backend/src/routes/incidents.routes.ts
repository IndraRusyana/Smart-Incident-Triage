import { Router } from 'express';
import {
  getIncidents,
  patchIncidentCategory,
  postRetryIncidentSync,
} from '../controllers/incidents.controller';

const router = Router();

router.get('/', getIncidents);
router.patch('/:id', patchIncidentCategory);
router.post('/:id/retry', postRetryIncidentSync);

export default router;

