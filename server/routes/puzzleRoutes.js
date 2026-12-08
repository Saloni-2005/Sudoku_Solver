const express = require('express');
const router = express.Router();
const puzzleController = require('../controllers/puzzleController');

router.get('/random', puzzleController.getRandomPuzzle);

module.exports = router;
