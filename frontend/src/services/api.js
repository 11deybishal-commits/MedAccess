import axios from 'axios';

const isLocalHost =
  typeof window !== 'undefined' &&
  /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

const DEFAULT_API_BASE = isLocalHost
  ? 'http://localhost:5000/api'
  : 'https://medaccess-dlc0.onrender.com/api';

const rawApiEnv = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiEnv
  ? rawApiEnv.endsWith('/api')
    ? rawApiEnv
    : `${rawApiEnv}/api`
  : DEFAULT_API_BASE;

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const geminiKey = localStorage.getItem('gemini_api_key');
  if (geminiKey) {
    config.headers['x-gemini-api-key'] = geminiKey;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const aiService = {
  getStatus: () => api.get('/ai/status'),
  getBenchmarks: () => api.get('/ai/benchmarks'),
  getSymptoms: () => api.get('/ai/symptoms'),
  getRiskScore: (vitals) => api.post('/ai/risk-score', vitals),
  diagnose: (symptoms) => api.post('/ai/diagnose', { symptoms }),
  getMedicalInfo: (payload) => api.post('/ai/medical-info', payload),
  chat: (message, context) => api.post('/ai/chat', { message, context }),
  analyzeReportFile: (formData) =>
    api.post('/ai/analyze-report', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const liveMapService = {
  getHospitals: (lat, lng, radius = 5000) =>
    api.get('/hospitals/nearby', { params: { latitude: lat, longitude: lng, radius } }),
  getPharmacies: (lat, lng, radius = 5000) =>
    api.get('/pharmacies/nearby', { params: { latitude: lat, longitude: lng, radius } }),
  getAmbulances: (lat, lng, radius = 10000) =>
    api.get('/ambulances/nearby', { params: { latitude: lat, longitude: lng, radius } }),
  dispatchAmbulance: (payload) => api.post('/ambulances/dispatch', payload),
  updateHospitalAvailability: (id, payload) => api.put(`/hospitals/${id}/availability`, payload),
  geocode: (q) => api.get('/hospitals/geocode', { params: { q } }),
  getRoute: (fromLat, fromLng, toLat, toLng) =>
    api.get('/hospitals/route', { params: { fromLat, fromLng, toLat, toLng } }),
};

export default api;
