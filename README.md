# Sudoku – Daily Puzzle Challenge

A beginner-friendly, full-stack **MERN** (MongoDB, Express.js, React, Node.js) Sudoku web application with JWT HttpOnly cookie authentication, server-side puzzle validation, hints, persistent timers, game history, and personal statistics.

---

## Project Folder Structure

```text
SudokuSolver/
├── .gitignore
├── README.md
├── client/                         # React + Vite frontend
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx                 # Routes (public + protected)
│       ├── main.jsx                # React entry point
│       ├── index.css               # Responsive styles (desktop, tablet, mobile)
│       ├── components/
│       │   ├── GameCard.jsx        # Recent game summary card
│       │   ├── Navbar.jsx          # Responsive navigation bar
│       │   ├── NumberPad.jsx       # 1-9 number pad, Erase & Hint buttons
│       │   ├── ProtectedRoute.jsx  # Guards authenticated pages
│       │   ├── SudokuBoard.jsx     # Interactive 9x9 Sudoku grid
│       │   └── Timer.jsx           # MM:SS game timer
│       ├── context/
│       │   └── AuthContext.jsx     # Shared authentication state
│       ├── pages/
│       │   ├── Dashboard.jsx       # Welcome, stats, difficulty picker & recent games
│       │   ├── Game.jsx            # Main Sudoku gameplay page
│       │   ├── History.jsx         # Full game history table with filters
│       │   ├── Home.jsx            # Landing page
│       │   ├── Login.jsx           # Login form
│       │   └── Register.jsx        # Registration form
│       └── services/
│           ├── api.js              # Axios instance (withCredentials: true)
│           ├── authService.js      # Auth API calls
│           └── gameService.js      # Puzzle & Game API calls
└── server/                         # Node.js + Express backend
    ├── .env.example                # Environment variable template
    ├── .env                        # Local secrets (git-ignored)
    ├── package.json
    ├── server.js                   # Express entry point
    ├── config/
    │   └── db.js                   # MongoDB connection
    ├── controllers/
    │   ├── authController.js       # Register, login, logout, me
    │   ├── gameController.js       # Game CRUD, hints, submit, history, stats
    │   └── puzzleController.js     # Random puzzle & automatic seeding
    ├── data/
    │   └── puzzles.js              # 9 verified puzzles (Easy, Medium, Hard)
    ├── middleware/
    │   └── authMiddleware.js       # JWT cookie verification
    ├── models/
    │   ├── Game.js                 # Game progress schema
    │   ├── Puzzle.js               # Puzzle + private solution schema
    │   └── User.js                 # User schema
    └── routes/
        ├── authRoutes.js
        ├── gameRoutes.js
        └── puzzleRoutes.js
```

---

## Installation Instructions

1. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   ```

2. **Install frontend dependencies:**
   ```bash
   cd ../client
   npm install
   ```

---

## MongoDB Setup Instructions

### Option A: Local MongoDB (Default)
1. Install MongoDB Community Server and ensure the MongoDB service is running on port `27017`.
2. Use `MONGO_URI=mongodb://127.0.0.1:27017/sudoku_daily` in `server/.env`.

### Option B: MongoDB Atlas (Cloud)
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow your IP address under **Network Access**.
3. Copy your connection string and set `MONGO_URI` in `server/.env`.

> When the backend starts for the first time, it automatically seeds all 9 predefined Sudoku puzzles (3 Easy, 3 Medium, 3 Hard) if the `puzzles` collection is empty.

---

## Environment Variables

Copy `server/.env.example` to `server/.env` and update the values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/sudoku_daily
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

- **Never commit `server/.env`** to GitHub (it is already listed in `.gitignore`).
- Always use a long, random string for `JWT_SECRET` in production.

---

## Running the Application

Open **two terminals**:

**Terminal 1 — Start the Express backend (port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 — Start the React Vite frontend (port 5173):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## REST API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a new user account and set HttpOnly JWT cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials and set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Protected | Clear the authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return the currently authenticated user's profile |

### Puzzles (`/api/puzzles`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/puzzles/random?difficulty=easy` | Public | Return a random puzzle (`easy`, `medium`, or `hard`) without its solution |

### Games (`/api/games`) — All Protected
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/games` | Auth | Create a new game for the chosen difficulty |
| `GET` | `/api/games` | Auth | Get the logged-in user's game history (newest first) |
| `GET` | `/api/games/stats` | Auth | Get total, completed, unfinished, best/average time, and difficulty counts |
| `GET` | `/api/games/:id` | Auth + Owner | Get one game (with `initialBoard` and `currentBoard`, never `solution`) |
| `PUT` | `/api/games/:id` | Auth + Owner | Save `currentBoard` and `timeTaken`, or restart (`{ restart: true }`) |
| `POST` | `/api/games/:id/hint` | Auth + Owner | Reveal the correct digit for one empty cell (max 3 hints per game) |
| `POST` | `/api/games/:id/submit` | Auth + Owner | Validate current entries (`mode: "check"`) or complete board (`mode: "submit"`) |

---

## Authentication Workflow

1. **Register / Login**: The backend validates inputs, hashes passwords with `bcryptjs` (on register) or verifies hashes with `bcrypt.compare` (on login), signs a JWT containing `{ userId }`, and stores it in an **HttpOnly** cookie (`sameSite: 'lax'` in dev, `secure: true` + `sameSite: 'none'` in production).
2. **Session Persistence**: On app load, `AuthContext` calls `GET /api/auth/me` using Axios (`withCredentials: true`). The browser automatically sends the HttpOnly cookie.
3. **Authorization**: `authMiddleware.js` verifies the JWT cookie, loads the user from MongoDB (excluding `password`), and attaches `req.user`. Game controllers always verify `game.userId === req.user._id` so users can never read or modify another user's game.
4. **CSRF Protection**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify that any `Origin` header matches `CLIENT_URL`.

---

## Game Workflow

1. **Start a Game**: Choosing Easy, Medium, or Hard on the Dashboard or Game page calls `POST /api/games`. The backend picks a random puzzle from MongoDB, creates a `Game` record, and returns the starting grid (`0` = empty cell). The solution stays private on the server (`select: false`).
2. **Play & Auto-Save**: Players enter numbers `1–9` via the on-screen Number Pad or keyboard (and arrow keys to move). Fixed cells cannot be edited. Board edits and elapsed seconds auto-save via `PUT /api/games/:id`, so refreshing `/game/:id` restores both the board and timer.
3. **Hints**: Selecting an empty cell and clicking **Hint** calls `POST /api/games/:id/hint`. The backend reads the private solution, returns only that one digit, and increments `hintsUsed` (strictly capped at 3 per game).
4. **Validation & Completion**: **Check Answers** highlights incorrect filled cells without exposing the solution. **Submit Board** validates all 81 cells against the private solution and, when correct, marks the game `completed` and records `completedAt` and `timeTaken`.
5. **History & Statistics**: The Dashboard and History pages query `GET /api/games` and `GET /api/games/stats` so users can track their personal performance and resume unfinished games anytime.
