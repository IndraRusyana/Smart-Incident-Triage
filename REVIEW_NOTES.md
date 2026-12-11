# Review Notes

Catatan keputusan teknis dan *trade-offs* selama implementasi Smart Customer Feedback & Incident Triage System:

## 1. Keputusan Arsitektur
- **Single-Table Schema (`incidents`):** Menyimpan payload mentah, hasil AI triage, status sinkronisasi Notion & WhatsApp, `retry_count`, dan `last_error` dalam satu tabel mempermudah *query* agregasi metrik (`GET /api/metrics`) dan menjamin *idempotency* via `UNIQUE` index pada `message_id`.
- **Safe AI Parsing & Fallback:** Meskipun Gemini dikonfigurasi menggunakan *Structured Output* (`responseMimeType: "application/json"` + `responseSchema`), respons tetap dibersihkan dari potensi *markdown code fence* dan divalidasi ulang dengan **Zod**. Jika Gemini timeout/error, sistem jatuh ke nilai *fallback* aman tanpa menggagalkan penyimpanan pesan mentah.
- **Isolasi Kegagalan Integrasi:** Eksekusi Notion dan WhatsApp dibungkus `Promise.allSettled`, sehingga kegagalan salah satu layanan tidak menghalangi layanan lainnya.
- **Retry Hanya untuk Error Transien:** `withExponentialBackoff` hanya mengulang error transien (`429`, `500`, `502`, `503`, `504`, atau timeout) maksimal 3 kali (`500ms → 1000ms → 2000ms`). Error non-transien (`400`) langsung gagal agar tidak membuang waktu.

## 2. Simulasi Error untuk Demo & Testing
- Simulasi error pada integrasi mock dapat dikontrol melalui 3 mekanisme: environment variable (`SIMULATE_NOTION_ERROR`, `SIMULATE_WHATSAPP_ERROR`), HTTP header (`x-simulate-notion-error`, `x-simulate-whatsapp-error`), atau keyword pada teks pesan (`[SIMULATE_NOTION_500]`, `[SIMULATE_WHATSAPP_429]`, dll.).
- Pada `POST /api/incidents/:id/retry`, keyword simulasi dari teks pesan diabaikan secara default agar alur demo pemulihan tombol **Retry Sync** di dashboard berjalan mulus (tetap bisa dipaksa gagal lewat header/env saat testing).

## 3. Potensi Pengembangan Lanjutan (Production Readiness)
- Memindahkan pemrosesan AI triage & sinkronisasi pihak ketiga ke *message queue* (misalnya BullMQ + Redis) agar endpoint webhook selalu merespons sub-100ms meskipun terjadi lonjakan trafik atau retry.
- Menambahkan autentikasi webhook (verifikasi HMAC signature) serta autentikasi pengguna pada Dashboard Operasional.
- Menambahkan paginasi pada `GET /api/incidents` saat jumlah data membesar.

