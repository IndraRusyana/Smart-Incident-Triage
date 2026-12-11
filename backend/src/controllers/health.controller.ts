import { Request, Response } from 'express';
import { prisma } from '../config/database';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp,
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Failed to connect to PostgreSQL database',
        details:
          process.env.NODE_ENV === 'development' && error instanceof Error
            ? [error.message]
            : [],
      },
    });
  }
}

