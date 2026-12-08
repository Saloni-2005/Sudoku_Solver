import axios from 'axios';

// Shared Axios instance for talking to our Express backend.
// withCredentials: true tells the browser to send HttpOnly cookies with every request.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

export default api;
