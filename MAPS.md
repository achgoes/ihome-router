# MAPS.md — iHome - Router Codebase Map

> **Untuk AI Agent:** Baca file ini **pertama kali** sebelum menganalisa atau mengedit kode agar tidak melakukan scan ulang yang boros waktu.

## Ringkasan Proyek

- **Nama UI:** `iHome - Router` (nama paket di `package.json`: `ihome_router`, sebelumnya `9router-app`; folder repo & runtime data dir tetap `d:\9router` dan `~/.9router` untuk kompatibilitas).
- **Stack:** Next.js 16 (App Router, JS ESM, **bukan TypeScript**), React 19, Tailwind/PostCSS, Zustand, SQLite (`src/lib/db/`), engine routing/translasi di `open-sse/`.
- **Alias Import:** `@/*` → `src/*` (`jsconfig.json`).
- **Port:** Default `20128` (`custom-server.js`), `next dev` di `20127`.
- **Aturan Kustomisasi:** Semua kode lama yang diubah/dinonaktifkan **tidak dihapus**, melainkan di-comment dengan prefix `OLD:` tepat di atas kode baru.

---

## Struktur Direktori Utama

| Path | Peran |
|---|---|
| `src/app/` | Halaman Next.js App Router & API route handlers |
| `src/shared/` | Komponen UI bersama, constants, hooks, services, utils |
| `src/store/` | Zustand stores (`themeStore`, `settingsStore`, `providerStore`, dll.) |
| `src/i18n/` | Sistem lokalisasi runtime (`config.js`, `preference.js`, `runtime.js`, `RuntimeI18nProvider.js`) |
| `src/lib/` | Auth (JWT/OIDC/SAML), SQLite DB (`db/`), OAuth, tunnel backend, updater, network proxy |
| `src/sse/` | Glue handler antara API `/v1/*` dan engine `open-sse/` |
| `src/mitm/` | Server & cert MITM proxy lokal untuk tool CLI |
| `src/models/` | Index model helper |
| `src/dashboardGuard.js` | Guard auth & klasifikasi local/remote request |
| `src/instrumentation.js` | Hook startup Next.js |
| `src/proxy.js` | Middleware/proxy routing |
| `open-sse/` | Engine routing & translasi lintas provider (baca `open-sse/AGENTS.md` sebelum edit) |
| `public/` | Aset statis: logo terang/gelap (asli & terkompresi), favicon, icon PWA, provider icons, i18n literals |
| `cli/` | Paket CLI terpisah (`9router`) untuk launcher/tray |
| `scripts/` | Script utilitas build (`copy-standalone-assets.mjs`, `build-icon-font.mjs`, registry scripts) |
| `tests/` | Suite vitest independen |
| `custom-server.js` | Server produksi standalone + sanitasi `X-Forwarded-For` |

---

## Peta Kustomisasi `iHome - Router` (Aktif vs Di-comment)

### 1. Identitas & Tema Default
- `src/shared/constants/config.js` — `APP_CONFIG.name = "iHome - Router"`, `THEME_CONFIG.defaultTheme = "dark"`. (`UPDATER_CONFIG` & `GITHUB_CONFIG` masih menunjuk ke upstream `9router` — jangan diubah sembarangan.)
- `src/store/themeStore.js` — `toggleTheme()` diperbaiki agar selalu membalik tema aktif walau state awal `"system"`.
- `src/app/layout.js` — Metadata `<title>`, `icons.icon = "/ihomerouter-icon-64.png"`, `themeColor = "#070d1a"`, inline script tema default `'dark'`.
- `src/app/manifest.js` — `name`, `short_name = "iHome-Router"`, warna `#070d1a`, ikon PWA ke `/ihomerouter-icon-192.jpg` & `/ihomerouter-icon-512.jpg`.
- **Palet Warna (selaras dengan logo):**
  - `src/app/globals.css` — Light mode icy blue-white (`#f3f8fc`, text `#0b1629`, primary & icon accent `#1E66EE`); Dark mode deep midnight navy (`#070d1a`, surface `#101b33`, primary action & active/header icon `#1E66EE` / hover `#1652C8`).
  - `src/shared/constants/colors.js` — Sinkron dengan token palet `iHome - Router`.
  - `src/shared/components/Button.js`, `PricingModal.js`, `UsageStats.js`, `McpMarketplaceModal.js`, `profile/page.js`, `PxpipeClient.js`, dan chart tabs di `usage/components/*` — Tombol aktif/primary memakai `#1E66EE` (`rgb(30, 102, 238)`, hover `#1652C8`).
  - `public/backgrounds/wallpaper.svg` & `wallpaper-dark.svg` — Di-tint biru-cyan (file asli disimpan sebagai `*-old.svg`).
  - `src/app/landing/**` — Aksen landing page diubah ke cyan/indigo/midnight-navy.

### 2. Aset Logo di `public/`
| File | Ukuran | Penggunaan |
|---|---|---|
| `public/ihomerouter-terang.jpeg` | ~1.55 MB | Logo asli mode terang (jangan dihapus) |
| `public/ihomerouter-gelap.jpeg` | ~1.60 MB | Logo asli mode gelap (jangan dihapus) |
| `public/ihomerouter-terang-compressed.jpg` | 12.8 KB | Logo UI aktif mode terang (`dark:hidden`) |
| `public/ihomerouter-gelap-compressed.jpg` | 12.4 KB | Logo UI aktif mode gelap (`hidden dark:block`) |
| `public/ihomerouter-icon-64.png` | 8.3 KB | Favicon (`src/app/layout.js`) |
| `public/ihomerouter-icon-192.jpg` | 7.9 KB | PWA manifest icon 192×192 |
| `public/ihomerouter-icon-512.jpg` | 35.8 KB | PWA manifest icon 512×512 |

Dipakai adaptif terang/gelap di:
- `src/shared/components/Sidebar.js` (ikon + teks `iHome - Router`)
- `src/app/login/page.js`
- `src/shared/components/Footer.js`
- `src/app/landing/components/Navigation.js` & `src/app/landing/components/Footer.js` (selalu pakai versi gelap)

### 3. Bahasa (Default English - US; Opsi `US` & `ID`)
- `src/i18n/config.js` — `DEFAULT_LOCALE = "en"`, `LOCALE_NAMES.en = "English - US"`.
- `src/i18n/preference.js` — `LOCALE_STORAGE_KEY = "iHome-Router.locale"`.
- `src/shared/constants/locales.js` — `LOCALE_SHORT_CODES = { en: "US", id: "ID" }`.
- `src/shared/components/HeaderLanguage.js` — Menampilkan teks `US`/`ID` (bukan emoji bendera) dan membuka popup.
- `src/shared/components/LanguageSwitcher.js` — Popup difilter hanya `en` (`US` / `English - US`) dan `id` (`ID` / `Indonesia`).
- `src/app/api/locale/route.js` — Endpoint POST cookie `locale`.
- `public/i18n/literals/*.json` — Kamus terjemahan runtime.

### 4. Header & Sidebar
- `src/shared/components/Header.js`:
  - Deskripsi `MITM Proxy` dan `Agent Skills` diubah ke `iHome - Router`.
  - **Di-comment:** Tombol `Donate`, `<DonateModal />`, dan `<HeaderMenu />` (Change Log, Shutdown, Logout dropdown).
  - **Aktif di kanan atas:** `<ThemeToggle />`, `<HeaderLanguage />` (`US`/`ID`), dan tombol ikon **Logout** langsung.
- `src/shared/components/Sidebar.js`:
  - **Menu aktif utama:** `Endpoint & Key`, `Providers`, `Combo & Vision Adapter`, `Usage`, `Quota Tracker`, `Token Saver`.
  - **Menu System aktif:** `Media Providers`, `Console Log`, `Translator` (jika `enableTranslator`), `Settings` (`/dashboard/profile`).
  - **Di-comment (disembunyikan):** `CLI Tools`, `Proxy Pools`, `Skills`, `9Remote`, `9English`, dan auto-check update `/api/version`.
  - *Catatan:* Halaman & API untuk route yang disembunyikan tetap ada di disk (tidak di-redirect).

### 5. Endpoint & Backend Tunnel
- `src/app/(dashboard)/dashboard/endpoint/EndpointPageClient.js`:
  - **Aktif:** Baris `Local` endpoint & card `API Keys`.
  - **Di-comment:** Baris UI `Cloudflare Tunnel` & `Tailscale`, warning keamanan tunnel, toggle `Allow dashboard access via tunnel`, modal Enable/Disable Tunnel & Tailscale, serta polling `/api/tunnel/status` dan ping browser-side.
- **Backend tetap aktif (jangan dihapus):** `src/app/api/tunnel/*`, `src/lib/tunnel/*`, `src/app/api/proxy-pools/*` (dipakai komponen `Providers`/`Usage`/`NoAuthProxyCard`).

### 6. Auth & SAML
- `src/lib/auth/saml.js` — Default `issuer: settings?.samlIssuer || "urn:iHome-Router:sp"`.
- `src/lib/db/repos/settingsRepo.js` — `DEFAULT_SETTINGS.samlIssuer = "urn:iHome-Router:sp"`.
- `src/app/api/auth/saml/test/route.js` — Fallback `"urn:iHome-Router:sp"`.
- `src/app/(dashboard)/dashboard/profile/page.js` — Default/placeholder SAML `"urn:iHome-Router:sp"`, backup download `iHome-Router-backup-*.json`, metadata download `iHome-Router-sp-metadata.xml`, OIDC placeholder `iHome-Router`. (Info path DB tetap `~/.9router/db/data.sqlite` sesuai `src/lib/dataDir.js`.)
- `src/app/api/auth/login/route.js` & `src/app/login/page.js` — `RESET_HINT` menyebut `iHome-Router CLI (command: 9router)`.

---

## Peta Halaman Dashboard (`src/app/(dashboard)/dashboard/`)

| Folder Route | Status | Catatan |
|---|---|---|
| `endpoint/` | **Diubah** | Tunnel & Tailscale di-comment di `EndpointPageClient.js` |
| `providers/` | **Tanpa perubahan** | Daftar & detail koneksi provider |
| `combos/` | **Tanpa perubahan** | Combo & Vision Adapter |
| `usage/` | **Diubah** | Default biaya dalam Rupiah (`Rp IDR`) + USD halus di bawahnya & tombol switch `Rp IDR` / `$ USD` (`src/shared/utils/currency.js`, `usage/page.js`, `UsageStats.js`, `OverviewCards.js`, `UsageChart.js`, `UsageTable.js`); warna tab `#1E66EE` |
| `quota/` | **Tanpa perubahan** | Quota Tracker |
| `token-saver/` | **Tanpa perubahan** | RTK / Headroom / compression settings |
| `media-providers/` | Aktif (System) | Embedding, image, video, tts, stt, systemone, web |
| `console-log/` | Aktif (System) | Live server console log |
| `translator/` | Aktif kondisional (System) | Tampil jika `enableTranslator` aktif |
| `profile/` | **Diubah** | Settings, DB export/import, SAML/OIDC (`urn:iHome-Router:sp`), warna tombol tema & tab `#1E66EE` |
| `cli-tools/` | Disembunyikan dari Sidebar | Route & API masih ada |
| `proxy-pools/` | Disembunyikan dari Sidebar | Route & API masih ada (API dipakai `Usage`/`NoAuthProxyCard`) |
| `skills/` | Disembunyikan dari Sidebar | Route masih ada |
| `basic-chat/`, `pxpipe/`, `mitm/`, `settings/` | Tidak di Sidebar utama | Halaman internal / legacy (`PxpipeClient.js` tab `#1E66EE`) |

---

## Peta API (`src/app/api/`)

- `/api/v1/*` & `/api/v1beta/*` — Endpoint kompatibilitas AI (chat, responses, messages, embeddings, images, audio, models).
- `/api/auth/*` — `login`, `logout`, `status`, `reset-password`, `oidc`, `saml`.
- `/api/keys/*`, `/api/providers/*`, `/api/provider-nodes/*`, `/api/models/*`, `/api/combos/*`, `/api/usage/*`, `/api/pricing/*`.
- `/api/settings/*`, `/api/locale`, `/api/health`, `/api/init`, `/api/version`, `/api/shutdown`, `/api/tags`.
- `/api/oauth/*`, `/api/media-providers/*`, `/api/headroom/*`, `/api/pxpipe/*`, `/api/translator/*`, `/api/mcp/*`.
- `/api/tunnel/*`, `/api/proxy-pools/*`, `/api/cli-tools/*` — Backend tetap dipertahankan.

---

## Peta Engine `open-sse/` & Data `src/lib/`

- `open-sse/config/` — Konstanta provider, model, pricing, media, error, runtime.
- `open-sse/executors/` — Eksekutor request per provider (`default.js` untuk OpenAI-compatible; khusus untuk Claude, Codex, Gemini, Kiro, Cursor, web executors, dll.).
- `open-sse/handlers/` — `chatCore.js` (+ streaming/non-streaming/SSE helpers), embeddings, image, search, fetch, stt, tts, video, systemone.
- `open-sse/translator/` — Translasi request/response antar format (`request/`, `response/`, `concerns/`, `formats/`, `schema/`). Import baru wajib didaftarkan di `open-sse/translator/index.js`.
- `open-sse/rtk/` — Kompresi token pre-translate (fail-open).
- `src/lib/db/` — Layer SQLite (`driver.js`, `paths.js`, `schema.js`, `repos/*`, `migrations/*`, `backup.js`). `src/lib/localDb.js` adalah shim kompatibilitas.
- `src/lib/dataDir.js` — Resolusi folder data runtime (`DATA_DIR` env, atau fallback `~/.9router` / `%APPDATA%\9router`).
- `src/lib/auth/` — Session JWT (`dashboardSession.js`), `loginLimiter.js`, `oidc.js`, `saml.js`, `trustedPeer.js`.
- `src/lib/network/` — Outbound proxy, connection proxy, relay, `proxyTest.js`.
- `src/lib/oauth/` — Flow OAuth per provider.
