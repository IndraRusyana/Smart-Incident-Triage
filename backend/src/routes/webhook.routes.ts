import { Router } from 'express';
import { handleIncomingWebhook } from '../controllers/webhook.controller';

const router = Router();

router.post('/incoming-message', handleIncomingWebhook);

export default router;

