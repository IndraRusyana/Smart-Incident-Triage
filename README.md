# Smart Customer Feedback & Incident Triage System

Sistem otomatis untuk menerima pesan keluhan/masukan pelanggan melalui webhook, melakukan klasifikasi & ringkasan berbasis **Google Gemini API** (atau *rule-based mock analyzer* tanpa API key), mengeskalasi insiden `High`/`Critical` ke layanan pihak ketiga (mock **Notion** & **WhatsApp Auto-Reply**) dengan *retry exponential backoff* dan isolasi kegagalan, serta menyediakan **Dashboard Operasional** untuk pemantauan, filter urgensi, *manual override* kategori, dan *retry* sinkronisasi.

---

## Arsitektur & Tech Stack

- **Backend:** Node.js, Express, TypeScript, Zod, Prisma ORM
- **Database:** PostgreSQL 16 (tabel `incidents` dengan *idempotency* pada `message_id`)
- **Frontend:** React, Vite, TypeScript, Tailwind CSS
- **AI / LLM:** Google Gemini API (`@google/genai`, model `gemini-3.5-flash-lite`) + mode fallback Mock AI (`USE_MOCK_AI=true`)
- **Testing:** Vitest + Supertest (`/tests`)
- **DevOps:** Docker & Docker Compose (dengan PostgreSQL `pg_isready` healthcheck)

Spesifikasi teknis lengkap tersedia di [ARCHITECTURE_SPEC.md](./ARCHITECTURE_SPEC.md).

---

## Cara Menjalankan (Docker Compose — Rekomendasi)

1. Salin file environment:
   ```bash
   cp .env.example .env
   ```
   > Secara default `USE_MOCK_AI=true`, sehingga aplikasi dapat langsung dijalankan tanpa `GEMINI_API_KEY`. Untuk memakai Gemini API asli, isi `GEMINI_API_KEY` dan ubah `USE_MOCK_AI=false`.

2. Jalankan seluruh layanan (PostgreSQL, Backend, Frontend):
   ```bash
   docker compose up --build
   ```

3. Akses aplikasi:
   - **Frontend Dashboard:** `http://localhost:5173`
   - **Backend API:** `http://localhost:3000/api`
   - **Health Check:** `http://localhost:3000/api/health`

---

## Cara Menjalankan Secara Lokal (Tanpa Docker untuk App)

Pastikan PostgreSQL 16 berjalan dan `DATABASE_URL` di `.env` sudah sesuai.

```powershell
# 1. Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev

# 2. Frontend (terminal baru)
cd frontend
npm install
npm run dev
```

---

## Menjalankan Automated Tests

```powershell
cd backend
npm install
npm test
```

Lihat detail cakupan test di [tests/README.md](./tests/README.md).

---

## Ringkasan Endpoint API

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Cek status API & koneksi PostgreSQL |
| `POST` | `/api/webhooks/incoming-message` | Terima webhook, validasi Zod, AI triage, simpan DB, dan sinkronisasi Notion/WhatsApp (`High`/`Critical`) |
| `GET` | `/api/incidents` | Daftar insiden urut `created_at DESC` (opsional `?urgency=High\|Critical\|Medium\|Low`) |
| `GET` | `/api/metrics` | Metrik total pesan, jumlah `High`/`Critical`, dan distribusi kategori |
| `PATCH` | `/api/incidents/:id` | Manual override `category` dan set `is_manual_override=true` |
| `POST` | `/api/incidents/:id/retry` | Picu ulang sinkronisasi khusus layanan yang berstatus `FAILED` |

### Contoh Pengujian Webhook & Simulasi Error

```bash
curl -X POST http://localhost:3000/api/webhooks/incoming-message \
  -H "Content-Type: application/json" \
  -H "x-simulate-notion-error: 500" \
  -d '{
    "message_id": "MSG-2026-001",
    "sender_phone": "+6281234567890",
    "customer_name": "Budi Santoso",
    "message_text": "Aplikasi selalu force close saat saya klik tombol bayar!",
    "timestamp": "2026-11-30T10:00:00Z"
  }'
```

Header `x-simulate-notion-error: 500` (atau `429` / `timeout`) akan memicu 3x retry exponential backoff lalu menyimpan `notion_sync_status: "FAILED"` sementara `whatsapp_sync_status` tetap `"SUCCESS"`. Tim ops dapat menekan tombol **Retry Sync** di dashboard untuk memulihkan sinkronisasi.

