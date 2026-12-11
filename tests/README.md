# Automated Tests

Test suite menggunakan **Vitest** dan **Supertest** (tanpa memerlukan database PostgreSQL aktif karena Prisma di-mock pada test validasi HTTP).

## Daftar Test Suite
1. `webhook.validation.test.ts` — Validasi payload webhook (`400 Bad Request`), idempotency `message_id` (`409 Conflict`), validasi manual override kategori, dan validasi query filter urgensi.
2. `ai.parsing.test.ts` — Parsing JSON hasil AI, pembersihan markdown code fence (```` ```json ````), penolakan enum tidak valid, rule-based mock analyzer, dan nilai safe fallback.
3. `retry.integration.test.ts` — Retry maksimal 3 kali dengan exponential backoff (`500ms → 1000ms → 2000ms`), pemulihan pada percobaan ulang, tidak mengulang error non-transien (`400`), serta isolasi kegagalan Notion & WhatsApp melalui `Promise.allSettled`.

## Menjalankan Test
```powershell
cd backend
npm install
npm test
```
