import api from './api';

export async function getRandomPuzzle(difficulty) {
  const response = await api.get(`/puzzles/random?difficulty=${difficulty}`);
  return response.data;
}

export async function createGame(difficulty) {
  const response = await api.post('/games', { difficulty });
  return response.data;
}

export async function getGames() {
  const response = await api.get('/games');
  return response.data;
}

export async function getGameById(gameId) {
  const response = await api.get(`/games/${gameId}`);
  return response.data;
}

export async function updateGame(gameId, payload) {
  const response = await api.put(`/games/${gameId}`, payload);
  return response.data;
}

export async function requestHint(gameId, row, col) {
  const response = await api.post(`/games/${gameId}/hint`, { row, col });
  return response.data;
}

export async function submitGame(gameId, board, timeTaken, mode = 'submit') {
  const response = await api.post(`/games/${gameId}/submit`, {
    board,
    timeTaken,
    mode,
  });
  return response.data;
}

export async function getGameStats() {
  const response = await api.get('/games/stats');
  return response.data;
}

export async function deleteGame(gameId) {
  const response = await api.delete(`/games/${gameId}`);
  return response.data;
}
