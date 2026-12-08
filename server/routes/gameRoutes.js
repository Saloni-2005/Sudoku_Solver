const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');
const requireAuth = require('../middleware/authMiddleware');

// All game routes require authentication
router.use(requireAuth);

// Note: /stats is declared BEFORE /:id so Express does not treat "stats" as a game ID
router.get('/stats', gameController.getGameStats);

router.post('/', gameController.createGame);
router.get('/', gameController.getGames);
router.get('/:id', gameController.getGameById);
router.put('/:id', gameController.updateGame);
router.delete('/:id', gameController.deleteGame);
router.post('/:id/hint', gameController.requestHint);
router.post('/:id/submit', gameController.submitGame);

module.exports = router;
