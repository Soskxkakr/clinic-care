/**
 * Unit tests for LoginView component
 * Tests form validation, error display, and navigation on success
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import LoginView from '../src/views/LoginView.vue';
import * as api from '../src/services/api.js';
import * as auth from '../src/utils/auth.js';

describe('LoginView', () => {
  let router;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    
    // Reset all mocks
    vi.clearAllMocks();
    
    // Create a fresh router for each test
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'Login', component: { template: '<div>Login</div>' } },
        { path: '/', name: 'Home', component: { template: '<div>Home</div>' } },
      ],
    });
  });

  describe('Form Validation', () => {
    it('should render login form with username and password fields', () => {
      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.find('#username').exists()).toBe(true);
      expect(wrapper.find('#password').exists()).toBe(true);
      expect(wrapper.find('button[type="submit"]').exists()).toBe(true);
    });

    it('should have required attributes on input fields', () => {
      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      const usernameInput = wrapper.find('#username');
      const passwordInput = wrapper.find('#password');

      expect(usernameInput.attributes('required')).toBeDefined();
      expect(passwordInput.attributes('required')).toBeDefined();
      expect(passwordInput.attributes('type')).toBe('password');
    });

    it('should update form data when user types', async () => {
      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('testuser');
      await wrapper.find('#password').setValue('testpass');

      expect(wrapper.vm.username).toBe('testuser');
      expect(wrapper.vm.password).toBe('testpass');
    });
  });

  describe('Error Message Display', () => {
    it('should display error message for 401 authentication failure', async () => {
      vi.spyOn(api, 'login').mockRejectedValue({
        response: {
          status: 401,
          data: { detail: 'Invalid credentials' },
        },
      });

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('wronguser');
      await wrapper.find('#password').setValue('wrongpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Invalid username or password');
    });

    it('should display error message for network failure', async () => {
      vi.spyOn(api, 'login').mockRejectedValue({
        request: {},
      });

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('testuser');
      await wrapper.find('#password').setValue('testpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Unable to connect to server');
    });

    it('should display custom error message from server', async () => {
      vi.spyOn(api, 'login').mockRejectedValue({
        response: {
          status: 500,
          data: { detail: 'Server error occurred' },
        },
      });

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('testuser');
      await wrapper.find('#password').setValue('testpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Server error occurred');
    });

    it('should clear error message on new submission', async () => {
      vi.spyOn(api, 'login')
        .mockRejectedValueOnce({
          response: {
            status: 401,
            data: { detail: 'Invalid credentials' },
          },
        })
        .mockResolvedValueOnce({
          access_token: 'valid-token',
          token_type: 'bearer',
        });

      vi.spyOn(auth, 'saveToken');

      await router.push('/login');
      await router.isReady();

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      // First submission - should fail
      await wrapper.find('#username').setValue('wronguser');
      await wrapper.find('#password').setValue('wrongpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Invalid username or password');

      // Second submission - should succeed
      await wrapper.find('#username').setValue('admin');
      await wrapper.find('#password').setValue('admin123');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      // Error message should be cleared
      expect(wrapper.vm.errorMessage).toBe('');
    });

    it('should not display error message initially', () => {
      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    });
  });

  describe('Navigation on Success', () => {
    it('should navigate to "/" after successful login', async () => {
      vi.spyOn(api, 'login').mockResolvedValue({
        access_token: 'test-token-123',
        token_type: 'bearer',
      });

      const saveTokenSpy = vi.spyOn(auth, 'saveToken');

      await router.push('/login');
      await router.isReady();

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('admin');
      await wrapper.find('#password').setValue('admin123');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(api.login).toHaveBeenCalledWith('admin', 'admin123');
      expect(saveTokenSpy).toHaveBeenCalledWith('test-token-123');
      expect(router.currentRoute.value.path).toBe('/');
    });

    it('should save token before navigation', async () => {
      const callOrder = [];

      vi.spyOn(api, 'login').mockResolvedValue({
        access_token: 'test-token',
        token_type: 'bearer',
      });

      vi.spyOn(auth, 'saveToken').mockImplementation(() => {
        callOrder.push('saveToken');
      });

      await router.push('/login');
      await router.isReady();

      const originalPush = router.push;
      router.push = vi.fn((...args) => {
        callOrder.push('navigate');
        return originalPush(...args);
      });

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('admin');
      await wrapper.find('#password').setValue('admin123');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(callOrder).toEqual(['saveToken', 'navigate']);
    });

    it('should not navigate on login failure', async () => {
      vi.spyOn(api, 'login').mockRejectedValue({
        response: {
          status: 401,
          data: { detail: 'Invalid credentials' },
        },
      });

      await router.push('/login');
      await router.isReady();

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('wronguser');
      await wrapper.find('#password').setValue('wrongpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(router.currentRoute.value.path).toBe('/login');
    });
  });

  describe('Loading State', () => {
    it('should show loading state during login', async () => {
      let resolveLogin;
      const loginPromise = new Promise((resolve) => {
        resolveLogin = resolve;
      });

      vi.spyOn(api, 'login').mockReturnValue(loginPromise);

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('admin');
      await wrapper.find('#password').setValue('admin123');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toBe(true);
      expect(wrapper.find('button[type="submit"]').text()).toContain('Signing in...');
      expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined();

      resolveLogin({ access_token: 'token', token_type: 'bearer' });
      await wrapper.vm.$nextTick();
    });

    it('should reset loading state after login completes', async () => {
      vi.spyOn(api, 'login').mockResolvedValue({
        access_token: 'test-token',
        token_type: 'bearer',
      });

      vi.spyOn(auth, 'saveToken');

      await router.push('/login');
      await router.isReady();

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('admin');
      await wrapper.find('#password').setValue('admin123');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should reset loading state after login fails', async () => {
      vi.spyOn(api, 'login').mockRejectedValue({
        response: {
          status: 401,
          data: { detail: 'Invalid credentials' },
        },
      });

      const wrapper = mount(LoginView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#username').setValue('wronguser');
      await wrapper.find('#password').setValue('wrongpass');
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined();
    });
  });
});
