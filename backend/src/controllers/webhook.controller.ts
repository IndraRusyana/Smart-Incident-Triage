import { NextFunction, Request, Response } from 'express';
import { AppError, formatZodDetails } from '../middleware/errorHandler';
import { incomingWebhookSchema } from '../schemas/incident.schema';
import { processIncomingWebhook } from '../services/incident.service';

function readHeaderString(req: Request, name: string): string | undefined {
  const value = req.header(name);
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export async function handleIncomingWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = incomingWebhookSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid webhook payload',
        formatZodDetails(parsed.error)
      );
    }

    const incident = await processIncomingWebhook(parsed.data, {
      notionError: readHeaderString(req, 'x-simulate-notion-error'),
      whatsappError: readHeaderString(req, 'x-simulate-whatsapp-error'),
    });

    res.status(201).json(incident);
  } catch (error) {
    next(error);
  }
}

