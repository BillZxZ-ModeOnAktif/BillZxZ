# BillZxZ Store — Panduan Deploy ke Vercel

## Struktur Folder
```
billzxz-app/
├── api/
│   ├── login.js          ← endpoint login (+ Discord notif)
│   ├── register.js       ← endpoint register (+ Discord notif)
│   └── rows.js           ← endpoint data penjualan (+ Discord laporan)
├── public/
│   └── index.html        ← frontend (semua UI)
├── SUPABASE_SCHEMA.sql   ← jalankan ini di Supabase
├── package.json
├── vercel.json
└── README.md
```

---

## LANGKAH 1 — Setup Supabase

1. Buka **https://supabase.com** → Sign Up gratis
2. Klik **New Project** → nama: `billzxz-store`
3. Tunggu project dibuat (~2 menit)
4. Buka menu **SQL Editor** di sidebar kiri
5. Copy-paste seluruh isi `SUPABASE_SCHEMA.sql` → klik **Run**

### Ambil Credentials Supabase:
- Buka **Settings > API**
- Salin **Project URL** → `SUPABASE_URL`
- Salin **service_role** key (bukan anon!) → `SUPABASE_SERVICE_KEY`

---

## LANGKAH 2 — Deploy ke Vercel

1. Buka **https://vercel.com** → Login
2. Klik **Add New Project** → Upload folder `billzxz-app`
3. Tambahkan **Environment Variables**:

| Key | Value |
|-----|-------|
| `SUPABASE_URL` | `https://aejxirlxcsdikwuacdmz.supabase.co` |
| `SUPABASE_SERVICE_KEY` | service_role key dari Supabase |
| `JWT_SECRET` | string panjang acak (contoh: `billzxz-super-secret-2025-xyz`) |
| `DISCORD_WEBHOOK_URL` | `https://discord.com/api/webhooks/1479022096226058295/F2saXoNPI6YPHunlN1VXdkeITL5V22FQkC3mhJ2kqNw0CBg28CG908ZXjdyLYJP9RG57` |

4. Klik **Deploy** → tunggu 1-2 menit

---

## FITUR DISCORD WEBHOOK

Notifikasi otomatis dikirim ke Discord saat:
- ✅ **User Daftar** — embed hijau dengan detail akun baru
- 🔐 **User Login** — embed biru dengan info sesi
- 📊 **Data Tersimpan** — embed laporan lengkap: modal, pendapatan, keuntungan, margin, top items

Plus tombol **"Kirim ke Discord"** di UI untuk trigger laporan manual kapan saja!

---

## FAQ

**Q: Apakah gratis?**
A: Ya! Vercel free + Supabase free cukup untuk penggunaan pribadi.

**Q: Data aman?**
A: Password di-hash dengan bcrypt. JWT token 7 hari. Row-level per user.
