/**
 * Token storage utilities for JWT authentication
 * Uses localStorage for token persistence
 */

const TOKEN_KEY = 'clinic_care_token';

/**
 * Save JWT token to localStorage
 * @param {string} token - JWT token to store
 */
export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Retrieve JWT token from localStorage
 * @returns {string|null} - JWT token or null if not found
 */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Remove JWT token from localStorage
 */
export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Check if user is authenticated (has valid token)
 * @returns {boolean} - true if token exists, false otherwise
 */
export function isAuthenticated() {
  return getToken() !== null;
}
