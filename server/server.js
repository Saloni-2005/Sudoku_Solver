const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

const connectDB = require('./config/db');
const { seedPuzzlesIfEmpty } = require('./controllers/puzzleController');
const authRoutes = require('./routes/authRoutes');
const puzzleRoutes = require('./routes/puzzleRoutes');
const gameRoutes = require('./routes/gameRoutes');

// Load environment variables from server/.env regardless of working directory
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// Trust Render's reverse proxy so Secure HttpOnly cookies work properly in production
app.set('trust proxy', 1);

// Middleware (strip trailing slash from CLIENT_URL if present)
const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true, // Allow HttpOnly cookies from the React frontend
  })
);
app.use(express.json());
app.use(cookieParser());

// Basic CSRF protection for state-changing requests:
// If the browser sends an Origin header, verify it matches our allowed frontend URL.
app.use((req, res, next) => {
  const isStateChanging = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const origin = req.headers.origin;

  if (isStateChanging && origin && origin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden request origin.',
    });
  }

  return next();
});

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Sudoku API is running.',
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/puzzles', puzzleRoutes);
app.use('/api/games', gameRoutes);

// 404 fallback for unknown API routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found.',
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  await seedPuzzlesIfEmpty();

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
