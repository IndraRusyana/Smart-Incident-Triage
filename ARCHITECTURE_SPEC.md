# Architecture & Technical Specification

**Project:** Smart Customer Feedback & Incident Triage System

Dokumen ini berfungsi sebagai _Single Source of Truth_ (spesifikasi awal) sebelum memulai proses _development_ bersama AI Coding Assistant.

---

## 1. Tech Stack

| Layer        | Teknologi                           | Keterangan                                                                            |
| :----------- | :---------------------------------- | :------------------------------------------------------------------------------------ |
| **Backend**  | Node.js (Express + TypeScript)      | Validasi menggunakan **Zod**, ORM menggunakan **Prisma** (atau `pg` query builder)    |
| **Database** | PostgreSQL 16                       | Penyimpanan data mentah webhook, hasil AI triage, dan log status sinkronisasi         |
| **Frontend** | React + Vite + Tailwind CSS         | TypeScript, state/fetching menggunakan Axios atau native `fetch`                      |
| **AI / LLM** | Google Gemini API (`@google/genai`) | Menggunakan model `gemini-2.5-flash` atau lainnya + opsi _structured mock_ via `.env` |
| **Testing**  | Jest + Supertest (atau Vitest)      | Minimal 3 _automated test_ (validasi, AI parsing, error handling/retry)               |
| **DevOps**   | Docker & Docker Compose             | Menjalankan Backend, Frontend, dan PostgreSQL secara lokal                            |

---

## 2. Skema Database (PostgreSQL)

Menggunakan satu tabel utama `incidents` agar ringkas, mudah di-query untuk metrik, dan mendukung _idempotency_ berdasarkan `message_id`.

### Tabel: `incidents`

| Kolom                  | Tipe Data      | Constraint / Default                       | Keterangan                                                                   |
| :--------------------- | :------------- | :----------------------------------------- | :--------------------------------------------------------------------------- |
| `id`                   | `UUID`         | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID internal insiden                                                          |
| `message_id`           | `VARCHAR(100)` | `UNIQUE`, `NOT NULL`                       | ID unik pesan dari webhook (mencegah duplikasi)                              |
| `sender_phone`         | `VARCHAR(30)`  | `NOT NULL`                                 | Nomor WhatsApp pengirim                                                      |
| `customer_name`        | `VARCHAR(150)` | `NOT NULL`                                 | Nama pelanggan                                                               |
| `message_text`         | `TEXT`         | `NOT NULL`                                 | Isi pesan keluhan/masukan mentah                                             |
| `received_at`          | `TIMESTAMPTZ`  | `NOT NULL`                                 | Timestamp dari payload webhook                                               |
| `category`             | `VARCHAR(50)`  | `NOT NULL`                                 | `Bug/Technical Issue` \| `Billing` \| `Feature Request` \| `General Inquiry` |
| `sentiment`            | `VARCHAR(20)`  | `NOT NULL`                                 | `Positive` \| `Neutral` \| `Negative`                                        |
| `urgency`              | `VARCHAR(20)`  | `NOT NULL`                                 | `Low` \| `Medium` \| `High` \| `Critical`                                    |
| `summary`              | `TEXT`         | `NOT NULL`                                 | Ringkasan tindakan maksimal 2 kalimat                                        |
| `is_manual_override`   | `BOOLEAN`      | `DEFAULT FALSE`                            | Penanda jika kategori diubah manual oleh tim ops                             |
| `notion_sync_status`   | `VARCHAR(20)`  | `DEFAULT 'SKIPPED'`                        | `SKIPPED` \| `PENDING` \| `SUCCESS` \| `FAILED`                              |
| `whatsapp_sync_status` | `VARCHAR(20)`  | `DEFAULT 'SKIPPED'`                        | `SKIPPED` \| `PENDING` \| `SUCCESS` \| `FAILED`                              |
| `retry_count`          | `INT`          | `DEFAULT 0`                                | Jumlah percobaan ulang sinkronisasi                                          |
| `last_error`           | `TEXT`         | `NULLABLE`                                 | Pesan error terakhir jika integrasi pihak ketiga gagal                       |
| `created_at`           | `TIMESTAMPTZ`  | `DEFAULT NOW()`                            | Waktu record dibuat                                                          |
| `updated_at`           | `TIMESTAMPTZ`  | `DEFAULT NOW()`                            | Waktu terakhir record diperbarui                                             |

> **Catatan:** Untuk pesan dengan urgensi `Low` atau `Medium`, status `notion_sync_status` dan `whatsapp_sync_status` diset ke `SKIPPED`.

---

## 3. Kontrak API (REST Endpoints)

Base URL: `/api`

### 3.1. Webhook Receiver

- **Endpoint:** `POST /api/webhooks/incoming-message`
- **Deskripsi:** Menerima payload pesan masuk, memvalidasi dengan Zod, menyimpan data, menjalankan analisis Gemini AI, dan memicu Notion/WhatsApp jika urgensi `High` atau `Critical`.
- **Request Body:**
  ```json
  {
    "message_id": "MSG-2026-001",
    "sender_phone": "+6281234567890",
    "customer_name": "Budi Santoso",
    "message_text": "Aplikasi selalu force close saat saya klik tombol bayar!",
    "timestamp": "2026-11-30T10:00:00Z"
  }
  ```
- **Response `201 Created`:** Mengembalikan objek `incident` lengkap dengan hasil AI Triage dan status sinkronisasi.
- **Response `400 Bad Request`:** Jika validasi payload gagal (menyertakan detail field yang error).
- **Response `409 Conflict`:** Jika `message_id` sudah pernah diproses sebelumnya.

### 3.2. Daftar Insiden (Incident Feed)

- **Endpoint:** `GET /api/incidents`
- **Query Params (Opsional):** `?urgency=High` (atau `Low`, `Medium`, `Critical`)
- **Response `200 OK`:** Array of `incidents`, diurutkan dari `created_at DESC`.

### 3.3. Metrics Overview

- **Endpoint:** `GET /api/metrics`
- **Response `200 OK`:**
  ```json
  {
    "total_messages": 24,
    "high_critical_count": 7,
    "category_distribution": {
      "Bug/Technical Issue": 10,
      "Billing": 6,
      "Feature Request": 5,
      "General Inquiry": 3
    }
  }
  ```

### 3.4. Manual Override Kategori

- **Endpoint:** `PATCH /api/incidents/:id`
- **Request Body:**
  ```json
  {
    "category": "Billing"
  }
  ```
- **Deskripsi:** Mengubah nilai `category` (wajib sesuai enum yang valid) dan mengubah `is_manual_override` menjadi `true`.
- **Response `200 OK`:** Objek `incident` yang sudah diperbarui.

### 3.5. Re-trigger / Retry Sinkronisasi

- **Endpoint:** `POST /api/incidents/:id/retry`
- **Deskripsi:** Memicu ulang sinkronisasi Notion dan/atau WhatsApp hanya untuk layanan yang berstatus `FAILED`.
- **Response `200 OK`:** Objek `incident` dengan status sinkronisasi dan `retry_count` terbaru.

---

## 4. Strategi LLM (Google Gemini API)

1. **Structured Output:**
   - Gunakan fitur _Structured Output_ (`responseMimeType: "application/json"` dan `responseSchema`) pada Gemini API agar respons selalu mengikuti skema JSON yang ketat (`category`, `sentiment`, `urgency`, `summary`).
2. **Safe Parsing & Validasi Ganda:**
   - Meskipun menggunakan _Structured Output_, tetap bersihkan potensi _markdown code fence_ (` ```json ... ``` `) sebelum `JSON.parse()`.
   - Validasi hasil parsing menggunakan **Zod** untuk memastikan setiap nilai enum cocok dengan daftar yang diizinkan.
3. **Fallback Mode (Mock AI):**
   - Sediakan variabel environment `USE_MOCK_AI=true|false` dan `GEMINI_API_KEY`.
   - Jika `USE_MOCK_AI=true` atau `GEMINI_API_KEY` kosong, sistem otomatis menggunakan _rule-based mock analyzer_ agar reviewer tetap bisa menjalankan dan menguji aplikasi tanpa perlu API key.

---

## 5. Aturan Error Handling & Retry

### 5.1. Kegagalan AI Triage (Fallback)

Jika Gemini API mengalami _timeout_, _rate limit_, atau mengembalikan format yang tidak valid meski sudah dibersihkan:

- Sistem **tidak boleh crash** dan data mentah webhook tetap tersimpan di database.
- Gunakan nilai _fallback_ aman:
  - `category`: `"General Inquiry"`
  - `sentiment`: `"Neutral"`
  - `urgency`: `"Medium"`
  - `summary`: `"Automated AI analysis failed; requires manual review."`

### 5.2. Kegagalan Integrasi Pihak Ketiga (Notion & WhatsApp Mock)

- **Simulasi Error:** Layanan _mock_ Notion dan WhatsApp harus mendukung simulasi error (misal HTTP `429 Too Many Requests`, `500 Internal Server Error`, atau _timeout_) yang bisa dikontrol via _environment variable_ atau _header/keyword_ khusus untuk kebutuhan demo dan _automated testing_.
- **Mekanisme Retry:**
  - Terapkan _retry_ otomatis maksimal **3 kali** dengan **exponential backoff** (misal jeda `500ms` → `1000ms` → `2000ms`) khusus untuk error transien (`429`, `500`, `502`, `503`, `504`, atau _network timeout_).
  - Isolasi kegagalan: jika Notion gagal, WhatsApp Auto-Reply tetap harus dieksekusi (gunakan `Promise.allSettled`).
  - Jika setelah 3 kali percobaan masih gagal, simpan status `FAILED` dan catat pesan error ke kolom `last_error` agar tim operasional bisa memicu ulang via tombol **Retry** di dashboard.

### 5.3. Format Error Response Global (Backend)

Semua error API mengembalikan format JSON yang konsisten:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid webhook payload",
    "details": []
  }
}
```
