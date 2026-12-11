import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    incident: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

vi.mock('../backend/src/config/database', () => ({
  prisma: prismaMock,
}));

import app from '../backend/src/app';

describe('Webhook & Incident API Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 Bad Request with field details when webhook payload is invalid', async () => {
    const res = await request(app)
      .post('/api/webhooks/incoming-message')
      .send({
        message_id: '',
        sender_phone: '+6281234567890',
        customer_name: 'Budi Santoso',
        timestamp: 'not-a-valid-date',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Invalid webhook payload');
    expect(Array.isArray(res.body.error.details)).toBe(true);

    const fields = res.body.error.details.map((d: { field: string }) => d.field);
    expect(fields).toContain('message_id');
    expect(fields).toContain('message_text');
    expect(fields).toContain('timestamp');
    expect(prismaMock.incident.create).not.toHaveBeenCalled();
  });

  it('returns 409 Conflict when message_id already exists (idempotency)', async () => {
    prismaMock.incident.findUnique.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      messageId: 'MSG-2026-001',
    });

    const res = await request(app)
      .post('/api/webhooks/incoming-message')
      .send({
        message_id: 'MSG-2026-001',
        sender_phone: '+6281234567890',
        customer_name: 'Budi Santoso',
        message_text: 'Aplikasi force close saat bayar!',
        timestamp: '2026-11-30T10:00:00Z',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_MESSAGE');
    expect(prismaMock.incident.create).not.toHaveBeenCalled();
  });

  it('returns 400 Bad Request when PATCH /api/incidents/:id receives an invalid category', async () => {
    const res = await request(app)
      .patch('/api/incidents/11111111-1111-4111-8111-111111111111')
      .send({ category: 'Invalid Category' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(prismaMock.incident.update).not.toHaveBeenCalled();
  });

  it('returns 400 Bad Request when GET /api/incidents receives an invalid urgency filter', async () => {
    const res = await request(app).get('/api/incidents?urgency=SuperUrgent');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(prismaMock.incident.findMany).not.toHaveBeenCalled();
  });
});

