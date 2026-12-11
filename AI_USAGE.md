# AI Usage Log

Dokumen ini mencatat bagaimana AI Coding Assistant dimanfaatkan secara terstruktur dan bertahap berdasarkan spesifikasi awal pada `ARCHITECTURE_SPEC.md`.

## Metodologi Pengembangan Bertahap

1. **Tahap 1 — Fondasi & Infrastruktur**
   - Membuat struktur direktori `/backend`, `/frontend`, `/tests`, `.env.example`, dan `docker-compose.yml` dengan PostgreSQL `pg_isready` healthcheck.
   - Menyusun skema Prisma & migrasi SQL untuk tabel `incidents` beserta endpoint `GET /api/health` yang memeriksa koneksi database.
2. **Tahap 2 — Backend Core (Webhook, AI Triage, Retry & REST API)**
   - Mengimplementasikan validasi payload dengan Zod, *idempotency* berbasis `message_id`, format error JSON global, dan serializer `snake_case`.
   - Mengimplementasikan `ai.service.ts` (Gemini Structured Output + safe fence stripping + rule-based mock + safe fallback).
   - Mengimplementasikan `retry.ts` (exponential backoff 3x) dan `integration.service.ts` (mock Notion & WhatsApp dengan isolasi `Promise.allSettled` dan kontrol simulasi error).
   - Mengimplementasikan seluruh endpoint API (`POST /api/webhooks/incoming-message`, `GET /api/incidents`, `GET /api/metrics`, `PATCH /api/incidents/:id`, `POST /api/incidents/:id/retry`).
3. **Tahap 3 — Frontend Operational Dashboard**
   - Membangun antarmuka React + Vite + Tailwind CSS: status health live, kartu metrik & distribusi kategori, filter urgensi, *inline manual category override*, tombol *Retry Sync*, dan modal *Simulate Webhook*.
4. **Tahap 4 — Automated Tests & Dokumentasi**
   - Menyusun test suite Vitest + Supertest di `/tests` (validasi webhook/idempotency, AI parsing/fallback, exponential backoff & isolasi kegagalan).
   - Menyusun dokumentasi `README.md`, `REVIEW_NOTES.md`, dan `AI_USAGE.md`.

## Kontrol Kualitas
- Seluruh implementasi dikunci mengacu pada `ARCHITECTURE_SPEC.md` sebagai *Single Source of Truth*.
- Verifikasi & eksekusi perintah build/test dikontrol langsung oleh developer sesuai alur kerja lokal.

