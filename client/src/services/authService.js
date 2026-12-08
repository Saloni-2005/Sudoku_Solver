import api from './api';

// Authentication API calls (connected to backend in Phase 3)
export async function registerUser(userData) {
  const response = await api.post('/auth/register', userData);
  return response.data;
}

export async function loginUser(credentials) {
  const response = await api.post('/auth/login', credentials);
  return response.data;
}

export async function logoutUser() {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}
