# iHome - Router

> **AchGoes - iHome Project**  
> AI Routing Gateway & Personal Infrastructure Dashboard

<p align="center">
  <img src="public/ihomerouter-gelap-compressed.jpg" alt="iHome - Router Logo" width="180" />
</p>

**iHome - Router** adalah gateway routing AI dan web dashboard pribadi untuk **AchGoes - iHome Project**. Aplikasi ini menyediakan satu endpoint lokal yang kompatibel dengan format OpenAI (`/v1/*`) untuk mengelola banyak provider AI, API key, combo fallback, pelacakan penggunaan & kuota, serta optimasi token dalam satu antarmuka terpusat.

---

## Fitur Utama yang Aktif

- **Endpoint & Key (`/dashboard/endpoint`)** — Konfigurasi endpoint lokal (`/v1`) dan manajemen API key (akses terbatas, limit penggunaan, rotasi).
- **Providers (`/dashboard/providers`)** — Koneksi multi-provider & multi-akun (OAuth maupun API Key) dengan fallback otomatis.
- **Combo & Vision Adapter (`/dashboard/combos`)** — Pengaturan model combo, strategi fallback/round-robin, serta adapter vision/media.
- **Usage (`/dashboard/usage`)** — Analitik penggunaan token, jumlah request, log permintaan, dan topologi routing.
- **Quota Tracker (`/dashboard/quota`)** — Pemantauan batas kuota per koneksi/provider.
- **Token Saver (`/dashboard/token-saver`)** — Kompresi prompt/output (RTK / Headroom) untuk menghemat konsumsi token.
- **System Tools** — `Media Providers` (Embedding, Image, Video, TTS, STT, Web Fetch & Search), `Console Log`, `Translator` (opsional), dan `Settings` (tema, keamanan, backup/restore SQLite, OIDC & SAML 2.0).

---

## Identitas & Kustomisasi Pribadi (AchGoes - iHome Project)

Proyek ini telah disesuaikan khusus untuk penggunaan pribadi:

- **Branding:** Seluruh antarmuka menggunakan nama **iHome - Router** (identifier teknis: `iHome-Router`, default SAML SP Entity ID: `urn:iHome-Router:sp`).
- **Logo Adaptif Terang/Gelap:** Otomatis menyesuaikan mode tema menggunakan aset terkompresi di `public/` (`ihomerouter-terang-compressed.jpg` untuk mode terang, `ihomerouter-gelap-compressed.jpg` untuk mode gelap, serta favicon/PWA icon khusus) tanpa menghapus file asli.
- **Tema & Palet Warna:** Default otomatis **Dark Mode** bernuansa midnight navy (`#070d1a`) dengan aksen cyan (`#22d3ee`) dan tombol aksi utama biru **`#1E66EE`** (hover `#1652C8`). Mode terang memakai nuansa icy blue-white (`#f3f8fc`).
- **Header Ringkas:** Tombol *Donate* dihilangkan; area kanan atas berisi tombol ubah tema terang/gelap, pemilih bahasa singkat **`US` / `ID`** (default `English - US`, pilihan via popup), dan tombol **Logout** langsung.
- **Sidebar & Endpoint Minimalis:** Menu `CLI Tools`, `Proxy Pools`, `Skills`, `9Remote`, `9English`, pengecekan update otomatis, serta UI `Cloudflare Tunnel` & `Tailscale` disembunyikan (di-comment agar tetap mudah dikembalikan jika dibutuhkan).
- **Preservasi Kode (`OLD:`):** Seluruh kode bawaan yang diganti atau dinonaktifkan tetap disimpan dalam bentuk komentar berawalan `OLD:`.

---

## Stack & Struktur Ringkas

- **Framework:** Next.js 16 (App Router, JavaScript ESM) & React 19
- **Styling:** Tailwind CSS v4 + Liquid Glass tokens (`src/app/globals.css`)
- **State & Storage:** Zustand (`src/store/`), SQLite (`src/lib/db/` dengan fallback `sql.js`)
- **Routing Engine:** `open-sse/` (format translator, executor per provider, RTK compression)

| Path | Keterangan |
|---|---|
| `src/app/` | Halaman App Router (`/dashboard`, `/login`, `/landing`) & API routes (`/api/*`) |
| `src/shared/` | Komponen UI bersama, konstanta, hooks, dan utilitas |
| `src/i18n/` | Lokalisasi runtime (`US` / `ID`) |
| `src/lib/` | Auth (JWT/OIDC/SAML), SQLite repos, OAuth, network proxy |
| `open-sse/` | Engine routing & translasi lintas provider |
| `public/` | Logo terang/gelap (asli & terkompresi), favicon, PWA icons, wallpaper |
| `MAPS.md` | Peta lengkap codebase untuk mempercepat analisis & modifikasi oleh AI |

---

## Cara Menjalankan (Lokal / Windows)

> **Catatan Windows PowerShell:** Gunakan `npm.cmd` (atau jalankan lewat Command Prompt / `cmd`) bila eksekusi script `.ps1` dibatasi oleh Execution Policy.

### 1. Persiapan Environment
Salin `.env.example` menjadi `.env` lalu sesuaikan nilainya (jangan commit `.env`):

```powershell
Copy-Item .env.example .env
```

Variabel penting di `.env`:
- `JWT_SECRET` — secret acak yang panjang untuk session cookie dashboard
- `INITIAL_PASSWORD` — password awal login (ubah dari default `123456`!)
- `API_KEY_SECRET` & `MACHINE_ID_SALT` — secret untuk API key & identitas mesin
- `PORT` — port server runtime (default `20128` untuk produksi; `20127` untuk `next dev`)
- `DATA_DIR` — lokasi penyimpanan database (opsional; default memakai `~/.9router` / `%APPDATA%\9router`)

### 2. Install Dependency & Jalankan Development

```powershell
npm.cmd install
npm.cmd run dev
```

Akses melalui browser:
- Dashboard: `http://localhost:20127/dashboard`
- Halaman Login: `http://localhost:20127/login`

*(Untuk menjalankan di port `20128` pada PowerShell: `$env:PORT=20128; npm.cmd run dev`)*

### 3. Build & Jalankan Mode Production

```powershell
npm.cmd run build
npm.cmd run start
```

---

## Catatan Pemeliharaan & Keamanan

- **Lokasi Database:** Secara default SQLite tersimpan di `~/.9router/db/data.sqlite` (atau `%APPDATA%\9router\db\data.sqlite` di Windows) kecuali `DATA_DIR` diatur di `.env`. Fitur export/import backup JSON tersedia di halaman **Settings** (`/dashboard/profile`).
- **Keamanan:** Pastikan `INITIAL_PASSWORD` dan `JWT_SECRET` sudah diganti sebelum instance diakses dari jaringan luar/LAN. Jangan pernah membagikan file `.env`.
- **Panduan Modifikasi AI:** Baca [MAPS.md](MAPS.md) dan [AGENTS.md](AGENTS.md) sebelum melakukan perubahan kode baru.

---

<p align="center">
  <sub><strong>AchGoes - iHome Project</strong> · Built with iHome - Router</sub>
</p>
