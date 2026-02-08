/**
 * API service with JWT authentication handling
 * Provides methods for all backend API endpoints
 */

import axios from 'axios';
import { getToken, removeToken } from '../utils/auth.js';

// Create Axios instance with base configuration
const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add JWT token to Authorization header
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login only if not already on login page
      removeToken();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Login with username and password
 * @param {string} username - User's username
 * @param {string} password - User's password
 * @returns {Promise<{access_token: string, token_type: string}>}
 */
export async function login(username, password) {
  const response = await api.post('/login', { username, password });
  return response.data;
}

/**
 * Search diagnosis codes by search term
 * @param {string} searchTerm - Search term for code or description
 * @returns {Promise<Array<{id: number, code: string, description: string}>>}
 */
export async function searchDiagnosis(searchTerm) {
  const response = await api.get('/diagnosis', {
    params: { search: searchTerm },
  });
  return response.data;
}

/**
 * Create a new consultation
 * @param {Object} consultationData - Consultation data
 * @param {string} consultationData.patient_name - Patient name
 * @param {string} consultationData.notes - Consultation notes
 * @param {Array<number>} consultationData.diagnosis_code_ids - Diagnosis code IDs
 * @returns {Promise<Object>} - Created consultation
 */
export async function createConsultation(consultationData) {
  const response = await api.post('/consultation', consultationData);
  return response.data;
}

/**
 * Get all consultations
 * @returns {Promise<Array<Object>>} - List of consultations
 */
export async function getConsultations() {
  const response = await api.get('/consultation');
  return response.data;
}

export default api;
