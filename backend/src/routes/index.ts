import { Router } from 'express';
import healthRoutes from './health.routes';
import webhookRoutes from './webhook.routes';
import incidentsRoutes from './incidents.routes';
import metricsRoutes from './metrics.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/incidents', incidentsRoutes);
router.use('/metrics', metricsRoutes);

export default router;
