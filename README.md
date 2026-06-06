# Truth or Dare - Couple Sync

Aplikasi web Truth or Dare real-time untuk pasangan atau grup. Tidak perlu login/register, cukup buat Room, dapatkan Room Code, dan bagikan ke pasangan.

## Tech Stack

- **Backend**: Node.js, Express.js
- **Real-time**: Socket.io
- **Database**: MySQL dengan Sequelize ORM
- **Frontend**: React.js (Vite) + Tailwind CSS
- **State Management**: React Context

## Fitur

- ✅ Room-based synchronization tanpa login
- ✅ Real-time question sharing antar device
- ✅ Support untuk Truth, Dare, atau Random spin
- ✅ Multi-user support dalam satu room
- ✅ Responsive UI dengan Tailwind CSS

## Instalasi

### Prerequisites

- Node.js (v16 atau lebih baru)
- MySQL (v8.0 atau lebih baru)
- npm atau yarn

### Setup Backend

1. Install dependencies:
```bash
npm install
```

2. Buat file `.env` di root directory (copy dari `.env.example`):
```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=truth_or_dare
DB_USER=root
DB_PASSWORD=your_password

PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

3. Buat database MySQL:
```sql
CREATE DATABASE truth_or_dare;
```

4. Run seeder untuk mengisi data questions:
```bash
npm run seed
```

5. Start backend server:
```bash
npm run server
```

Backend akan berjalan di `http://localhost:3000`

### Setup Frontend

1. Masuk ke folder client:
```bash
cd client
npm install
```

2. Start development server:
```bash
npm run dev
```

Frontend akan berjalan di `http://localhost:5173`

### Run Both (Development)

Dari root directory, jalankan:
```bash
npm run dev
```

Ini akan menjalankan backend dan frontend secara bersamaan.

## Cara Menggunakan

1. Buka aplikasi di browser (`http://localhost:5173`)
2. Masukkan nama Anda
3. Pilih:
   - **Create New Room**: Untuk membuat room baru dan dapatkan room code
   - **Join Room**: Masukkan room code yang diberikan pasangan
4. Setelah partner bergabung, klik tombol spin untuk mendapatkan pertanyaan
5. Pertanyaan akan muncul secara bersamaan di semua device yang ada di room

## Socket.io Events

### Client → Server

- `join_room`: { roomCode, username }
- `request_spin`: { roomCode, type? } (type: 'TRUTH', 'DARE', atau null untuk random)

### Server → Client

- `room_joined`: { roomCode, username, users, isHost }
- `user_joined`: { socketId, username, users }
- `user_left`: { socketId, username }
- `spinning`: { roomCode }
- `receive_question`: { question, requestedBy }
- `error`: { message }

## Database Schema

### Questions Table

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key, Auto Increment |
| type | ENUM | 'TRUTH' atau 'DARE' |
| content | TEXT | Isi pertanyaan atau tantangan |
| category | STRING | Opsional (e.g., 'Soft', 'Hot', 'Funny') |
| createdAt | DATE | Timestamp |

## Project Structure

```
truth-or-dare/
├── server.js              # Express + Socket.io server
├── models/
│   ├── index.js          # Sequelize configuration
│   └── Question.js       # Question model
├── seeders/
│   └── seedQuestions.js  # Database seeder
├── client/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   └── GameRoom.jsx
│   │   ├── context/
│   │   │   └── GameContext.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── package.json
```

## License

ISC
