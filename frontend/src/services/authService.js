import api from './api.js';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  registerHospital: (data) => api.post('/auth/register-hospital', data),
  login: (data) => api.post('/auth/login', data),
  googleOAuth: (credential) => api.post('/auth/oauth/google', { credential }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// ─── Hospital Admin Service ────────────────────────────────────────────────────
export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getAppointments: (status = '', page = 1, limit = 50) =>
    api.get('/admin/appointments', { params: { status: status || undefined, page, limit } }),
  updateAppointment: (id, data) => api.put(`/admin/appointments/${id}`, data),
  getPatients: () => api.get('/admin/patients'),
  updateProfile: (data) => api.put('/admin/profile', data),
};

export const hospitalService = {
  getNearbyHospitals: (latitude, longitude, radius = 5000) =>
    api.get('/hospitals/nearby', {
      params: { latitude, longitude, radius },
    }),
  getHospitalDetails: (placeId) => api.get(`/hospitals/details/${placeId}`),
};

export const pharmacyService = {
  getNearbyPharmacies: (latitude, longitude, radius = 5000) =>
    api.get('/pharmacies/nearby', {
      params: { latitude, longitude, radius },
    }),
  getNearbyEmergencyServices: (latitude, longitude, radius = 5000, type = 'police') =>
    api.get('/pharmacies/emergency', {
      params: { latitude, longitude, radius, type },
    }),
};

export const donorService = {
  registerDonor: (data) => api.post('/donors/register', data),
  searchDonors: (params) => api.get('/donors/search', { params }),
  getAllDonors: () => api.get('/donors/all'),
  getMyProfile: () => api.get('/donors/my-profile'),
  updateProfile: (data) => api.put('/donors/update-profile', data),
};

export const bloodRequestService = {
  createRequest: (data) => api.post('/blood-requests', data),
  getRequests: (params) => api.get('/blood-requests', { params }),
  getMyRequests: () => api.get('/blood-requests/my-requests'),
  updateRequest: (id, data) => api.put(`/blood-requests/${id}`, data),
  deleteRequest: (id) => api.delete(`/blood-requests/${id}`),
};

export const resourceService = {
  reportResource: (data) => api.post('/resources', data),
  getVerifiedResources: (params) => api.get('/resources/verified', { params }),
  getPendingResources: () => api.get('/resources/pending'),
  getMyReports: () => api.get('/resources/my-reports'),
  verifyResource: (id) => api.put(`/resources/${id}/verify`),
  rejectResource: (id) => api.put(`/resources/${id}/reject`),
  deleteResource: (id) => api.delete(`/resources/${id}`),
};

export const ambulanceService = {
  registerAmbulance: (data) => api.post('/ambulances/register', data),
  updateLocation: (ambulanceId, location) =>
    api.put(`/ambulances/${ambulanceId}/location`, location),
  updateStatus: (ambulanceId, statusData) =>
    api.put(`/ambulances/${ambulanceId}/status`, statusData),
  getNearbyAmbulances: (latitude, longitude, radius = 5000) =>
    api.get('/ambulances/nearby', {
      params: { latitude, longitude, radius },
    }),
  trackAmbulance: (ambulanceId) => api.get(`/ambulances/${ambulanceId}/track`),
  callAmbulance: (ambulanceId, data) => api.post(`/ambulances/${ambulanceId}/call`, data),
  getAllAmbulances: () => api.get('/ambulances'),
};

export const reportService = {
  uploadReport: (formData) => api.post('/reports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMyReports: () => api.get('/reports'),
  deleteReport: (id) => api.delete(`/reports/${id}`),
  analyzeReport: (id) => api.post(`/reports/${id}/analyze`)
};

export const appointmentService = {
  book: (data) => api.post('/appointments', data),
  getMine: () => api.get('/appointments'),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  cancel: (id) => api.delete(`/appointments/${id}`)
};

export const biometricService = {
  record: (data) => api.post('/biometrics', data),
  getHistory: () => api.get('/biometrics'),
  getLatest: () => api.get('/biometrics/latest')
};




