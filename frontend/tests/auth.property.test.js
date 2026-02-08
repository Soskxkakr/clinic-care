/**
 * Property-based tests for authentication utilities
 * Feature: clinic-care
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { saveToken, getToken, removeToken, isAuthenticated } from '../src/utils/auth.js';

describe('Property 5: Frontend persists authentication tokens', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  it('should persist any valid token string in localStorage', () => {
    /**
     * Feature: clinic-care, Property 5: Frontend persists authentication tokens
     */
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        (token) => {
          // Save the token
          saveToken(token);
          
          // Token should be retrievable
          const retrievedToken = getToken();
          expect(retrievedToken).toBe(token);
          
          // isAuthenticated should return true
          expect(isAuthenticated()).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly handle token removal', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        (token) => {
          // Save and then remove the token
          saveToken(token);
          removeToken();
          
          // Token should not be retrievable
          expect(getToken()).toBe(null);
          
          // isAuthenticated should return false
          expect(isAuthenticated()).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should persist tokens across multiple save operations', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 500 }), { minLength: 1, maxLength: 10 }),
        (tokens) => {
          // Save each token and verify it's the current one
          for (const token of tokens) {
            saveToken(token);
            expect(getToken()).toBe(token);
            expect(isAuthenticated()).toBe(true);
          }
          
          // The last token should be the one stored
          expect(getToken()).toBe(tokens[tokens.length - 1]);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return false for isAuthenticated when no token exists', () => {
    fc.assert(
      fc.property(
        fc.constant(null),
        () => {
          // Ensure no token exists
          removeToken();
          
          // isAuthenticated should return false
          expect(isAuthenticated()).toBe(false);
          expect(getToken()).toBe(null);
        }
      ),
      { numRuns: 100 }
    );
  });
});
