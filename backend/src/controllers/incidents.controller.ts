import { NextFunction, Request, Response } from 'express';
import { AppError, formatZodDetails } from '../middleware/errorHandler';
import {
  incidentIdParamSchema,
  listIncidentsQuerySchema,
  updateCategorySchema,
} from '../schemas/incident.schema';
import {
  listIncidents,
  overrideIncidentCategory,
  retryIncidentSync,
} from '../services/incident.service';

function readHeaderString(req: Request, name: string): string | undefined {
  const value = req.header(name);
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export async function getIncidents(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsedQuery = listIncidentsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid query parameters',
        formatZodDetails(parsedQuery.error)
      );
    }

    const incidents = await listIncidents(parsedQuery.data.urgency);
    res.status(200).json(incidents);
  } catch (error) {
    next(error);
  }
}

export async function patchIncidentCategory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsedParams = incidentIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid incident ID',
        formatZodDetails(parsedParams.error)
      );
    }

    const parsedBody = updateCategorySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid category update payload',
        formatZodDetails(parsedBody.error)
      );
    }

    const updated = await overrideIncidentCategory(
      parsedParams.data.id,
      parsedBody.data.category
    );
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function postRetryIncidentSync(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsedParams = incidentIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid incident ID',
        formatZodDetails(parsedParams.error)
      );
    }

    const updated = await retryIncidentSync(parsedParams.data.id, {
      notionError: readHeaderString(req, 'x-simulate-notion-error'),
      whatsappError: readHeaderString(req, 'x-simulate-whatsapp-error'),
    });
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

