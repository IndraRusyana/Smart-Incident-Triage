import { NextFunction, Request, Response } from 'express';
import { getIncidentMetrics } from '../services/incident.service';

export async function getMetrics(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const metrics = await getIncidentMetrics();
    res.status(200).json(metrics);
  } catch (error) {
    next(error);
  }
}

