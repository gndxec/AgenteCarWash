import axios from 'axios';

const api = axios.create({
  baseURL: '',   // Vite dev proxy forwards /api → http://localhost:8000
  headers: { 'Content-Type': 'application/json' },
});

export default api;
