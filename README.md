# Truth or Dare - Couple Sync

Aplikasi web Truth or Dare real-time untuk pasangan atau grup. Mendukung sinkronisasi multi-device, fitur custom avatar & bingkai profil (profile frame), sistem lencana pencapaian (achievements), integrasi OIDC Single Sign-On (SSO) melalui Backendify SSO, serta verifikasi kode OTP berbasis email.

## Tech Stack

### Backend
- **Language**: Go (Golang) 1.25+
- **Framework**: Fiber v2
- **Database**: PostgreSQL 15+
- **ORM**: GORM (dengan fitur AutoMigrate & Auto Create Database)
- **Caching & State**: Redis
- **Real-time**: WebSocket (via `gofiber/contrib/websocket`)
- **Authentication**: JWT + Bcrypt + Email OTP (SMTP)
- **SSO Integration**: OIDC Single Sign-On (Backendify SSO dengan PKCE)

### Frontend
- **Framework**: React.js (Vite)
- **Styling**: Vanilla CSS & Tailwind CSS (Responsif untuk HP, Tablet, dan Desktop)
- **State Management**: React Context
- **HTTP Client**: Axios

---

## Fitur Utama

- 🔄 **Real-Time Room Synchronization**: Bermain secara sinkron di beberapa perangkat sekaligus menggunakan WebSocket.
- 🔑 **Backendify SSO & Hybrid Auth**: Mendaftar dan masuk menggunakan kombinasi Email & Password (diverifikasi lewat kode OTP yang dikirim ke email) atau menghubungkan akun dengan Backendify SSO.
- 🎨 **Avatar & Bingkai Profil (Profile Frames)**: Kustomisasi avatar dan frame profil (Bronze, Silver, Gold, Fire) yang tersimpan secara persisten di database (tidak hilang saat refresh).
- 🏆 **Lencana Pencapaian (Achievements)**: Sistem reward berupa lencana pencapaian baru yang bisa di-unlock seiring berjalannya permainan.
- 🔊 **Preferensi Suara Default**: Pengaturan untuk menyalakan/mematikan efek suara secara otomatis setiap kali masuk ke room baru.
- 🔒 **Kontrol Privasi Profil**: Opsi untuk membuat profil bersifat publik (bisa diintip/di-peek pemain lain di lobi) atau privat.

---

## Instalasi & Setup

### Setup Backend

1. Buka folder `backend`:
   ```bash
   cd backend
   ```

2. Buat file `.env` di folder `backend/` dan sesuaikan nilainya:
   ```env
   DB_TYPE=postgres
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=truth_or_dare
   DB_SCHEMA=public

   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_PASSWORD=
   REDIS_DB=0
   REDIS_TTL=3600

   APP_PORT=8000
   APP_NAME="Truth or Dare Backend"
   APP_URL=http://localhost:8000
   APP_SECRET=your_very_long_secret_key_here

   TRUST_PROXY=true
   CORS_ORIGIN=http://localhost:5175

   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_smtp_app_password

   SSO_CLIENT_ID=your_backendify_sso_client_id
   SSO_CLIENT_SECRET=your_backendify_sso_client_secret
   SSO_REDIRECT_URI=http://localhost:8000/auth/callback
   SSO_AUTH_SERVER=http://localhost:8800
   ```

3. Jalankan server backend (database & seeding database akan berjalan secara otomatis saat inisialisasi):
   ```bash
   go run main.go
   ```
   Backend akan aktif di `http://localhost:8000`.

---

### Setup Frontend

1. Buka folder `frontend`:
   ```bash
   cd frontend
   ```

2. Buat file `.env` di folder `frontend/` dan sesuaikan nilainya:
   ```env
   VITE_API_URL=http://localhost:8000
   VITE_WS_URL=ws://localhost:8000/ws

   VITE_SSO_CLIENT_ID=your_backendify_sso_client_id
   VITE_SSO_REDIRECT_URI=http://localhost:8000/auth/callback
   VITE_SSO_AUTH_SERVER=http://localhost:8800
   ```

3. Install dependensi frontend:
   ```bash
   npm install
   ```

4. Jalankan development server:
   ```bash
   npm run dev
   ```
   Frontend akan aktif di `http://localhost:5175`.

---

## Struktur Proyek

```
truth-or-dare/
├── backend/
│   ├── config/            # Inisialisasi Database (Postgres & GORM) & Redis
│   ├── controllers/       # Logika controller (Auth, Profile, Game WS)
│   ├── middlewares/       # Middleware JWT Authentication
│   ├── models/            # Definisi skema tabel GORM (User, dsb)
│   ├── routes/            # Mapping HTTP & WebSocket routes
│   ├── services/          # Logika bisnis (OIDC SSO, Auth Service)
│   ├── utils/             # Helper standar (Mailer, Randomizer, Validator)
│   ├── .env
│   ├── go.mod
│   └── main.go
├── frontend/
│   ├── src/
│   │   ├── components/    # UI reusable, Overlay Pemenang, Modal Profil, Roda Putar
│   │   ├── context/       # React Context (AuthContext, GameContext, ThemeContext)
│   │   ├── layouts/       # Layout Halaman Login/Register (Glassmorphism)
│   │   ├── pages/         # Login, Register, SsoCallback, GameRoom, Landing
│   │   ├── services/      # Konfigurasi HTTP Client Axios
│   │   ├── utils/         # Helper audio & OIDC PKCE
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env
│   └── package.json
└── README.md
```

## Lisensi
Aplikasi ini dilisensikan di bawah lisensi ISC.
