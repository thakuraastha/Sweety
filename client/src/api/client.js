const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const STORAGE_KEY = 'sweety.auth';

export class ApiError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors || {};
  }
}

export function getStoredAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function storeAuth(auth) {
  if (auth) localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  else localStorage.removeItem(STORAGE_KEY);
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getStoredAuth()?.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Please check your connection.');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Token expired or invalid: let the app log the user out.
    if (response.status === 401 && token) window.dispatchEvent(new Event('sweety:unauthorized'));
    throw new ApiError(response.status, data.error || 'Something went wrong.', data.errors);
  }

  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),

  listReadings: ({ page = 1, limit = 10 } = {}) => request(`/readings?page=${page}&limit=${limit}`),
  // Readings grouped by day (logbook), paginated by day
  listDays: ({ page = 1, limit = 7 } = {}) => request(`/readings/days?page=${page}&limit=${limit}`),
  createReading: (reading) => request('/readings', { method: 'POST', body: reading }),
  updateReading: (id, reading) => request(`/readings/${id}`, { method: 'PUT', body: reading }),
  deleteReading: (id) => request(`/readings/${id}`, { method: 'DELETE' }),

  // type: 'daily' | 'month-to-date' | 'monthly' | 'trend'
  getReport: (type, date) => request(`/reports/${type}?date=${date}`),

  // Patient: reminders logged by the daily reminder job
  listReminders: () => request('/reminders'),

  // Patient: doctors who can see my reports
  listDoctors: () => request('/doctors'),
  addDoctor: (email) => request('/doctors', { method: 'POST', body: { email } }),
  removeDoctor: (doctorId) => request(`/doctors/${doctorId}`, { method: 'DELETE' }),

  // Doctor: my patients and their reports
  listPatients: () => request('/patients'),
  getPatient: (patientId) => request(`/patients/${patientId}`),
  getPatientReport: (patientId, type, date) => request(`/patients/${patientId}/reports/${type}?date=${date}`),
  getPatientInsights: (patientId) => request(`/patients/${patientId}/insights`),

  // AI assistant (answers from verified, cited sources)
  assistantStatus: () => request('/assistant/status'),
  askAssistant: (message, history) => request('/assistant/chat', { method: 'POST', body: { message, history } }),

  // Patient: findings and lifestyle suggestions from my readings
  getInsights: (days = 30) => request(`/insights?days=${days}`),
  getCoachNote: () => request('/insights/coach'),

  // Doctor: alerts about my patients
  listAlerts: ({ unread = false } = {}) => request(`/alerts${unread ? '?unread=true' : ''}`),
  alertCount: () => request('/alerts/unread-count'),
  markAlertRead: (id) => request(`/alerts/${id}/read`, { method: 'POST' }),
  markAllAlertsRead: () => request('/alerts/read-all', { method: 'POST' }),
};
