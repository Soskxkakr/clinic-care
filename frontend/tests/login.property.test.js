/**
 * Property-based tests for login navigation
 * Feature: clinic-care
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import * as fc from 'fast-check';
import LoginView from '../src/views/LoginView.vue';
import * as api from '../src/services/api.js';
import * as auth from '../src/utils/auth.js';

describe('Property 12: Successful login navigates to consultation list', () => {
  let router;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    
    // Reset all mocks
    vi.clearAllMocks();
    vi.restoreAllMocks();
    
    // Create a fresh router for each test
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'Login', component: { template: '<div>Login</div>' } },
        { path: '/', name: 'Home', component: { template: '<div>Home</div>' } },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should navigate to "/" after successful login with any valid credentials', async () => {
    /**
     * Feature: clinic-care, Property 12: Successful login navigates to consultation list
     */
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 10, maxLength: 500 }),
        async (username, password, token) => {
          // Create fresh mocks for each iteration
          const loginSpy = vi.spyOn(api, 'login').mockResolvedValue({
            access_token: token,
            token_type: 'bearer',
          });
          
          const saveTokenSpy = vi.spyOn(auth, 'saveToken').mockImplementation(() => {});
          
          // Start at login route
          await router.push('/login');
          await router.isReady();
          
          // Mount the component
          const wrapper = mount(LoginView, {
            global: {
              plugins: [router],
            },
          });
          
          // Set form values
          await wrapper.find('#username').setValue(username);
          await wrapper.find('#password').setValue(password);
          
          // Submit the form
          await wrapper.find('form').trigger('submit.prevent');
          
          // Wait for async operations
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Verify login was called with correct credentials
          expect(loginSpy).toHaveBeenCalledWith(username, password);
          
          // Verify token was saved
          expect(saveTokenSpy).toHaveBeenCalledWith(token);
          
          // Verify navigation to home page
          expect(router.currentRoute.value.path).toBe('/');
          
          // Cleanup
          wrapper.unmount();
          loginSpy.mockRestore();
          saveTokenSpy.mockRestore();
        }
      ),
      { numRuns: 50, timeout: 10000 }
    );
  }, 15000);

  it('should not navigate when login fails', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        async (username, password) => {
          // Create fresh mocks for each iteration
          const loginSpy = vi.spyOn(api, 'login').mockRejectedValue({
            response: {
              status: 401,
              data: { detail: 'Invalid credentials' },
            },
          });
          
          const saveTokenSpy = vi.spyOn(auth, 'saveToken').mockImplementation(() => {});
          
          // Start at login route
          await router.push('/login');
          await router.isReady();
          
          // Mount the component
          const wrapper = mount(LoginView, {
            global: {
              plugins: [router],
            },
          });
          
          // Set form values
          await wrapper.find('#username').setValue(username);
          await wrapper.find('#password').setValue(password);
          
          // Submit the form
          await wrapper.find('form').trigger('submit.prevent');
          
          // Wait for async operations
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Verify login was called
          expect(loginSpy).toHaveBeenCalledWith(username, password);
          
          // Verify token was NOT saved
          expect(saveTokenSpy).not.toHaveBeenCalled();
          
          // Verify we stayed on login page
          expect(router.currentRoute.value.path).toBe('/login');
          
          // Verify error message is displayed
          expect(wrapper.text()).toContain('Invalid username or password');
          
          // Cleanup
          wrapper.unmount();
          loginSpy.mockRestore();
          saveTokenSpy.mockRestore();
        }
      ),
      { numRuns: 50, timeout: 10000 }
    );
  }, 15000);
});
