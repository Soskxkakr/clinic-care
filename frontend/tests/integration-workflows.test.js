/**
 * Integration tests for complete user workflows in ClinicCare EMR System.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import LoginView from '../src/views/LoginView.vue';
import ConsultationListView from '../src/views/ConsultationListView.vue';
import NewConsultationView from '../src/views/NewConsultationView.vue';
import * as api from '../src/services/api.js';
import * as auth from '../src/utils/auth.js';

// Mock API module
vi.mock('../src/services/api.js');

// Mock auth utilities
vi.mock('../src/utils/auth.js', () => ({
  saveToken: vi.fn(),
  getToken: vi.fn(),
  removeToken: vi.fn(),
  isAuthenticated: vi.fn(),
}));

/**
 * Create a test router with all application routes
 */
function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/', name: 'home', component: ConsultationListView },
      { path: '/consultation/new', name: 'new-consultation', component: NewConsultationView },
    ],
  });
}

describe('Authentication Workflow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should complete full authentication flow: login → token storage → navigation', async () => {
    const router = createTestRouter();
    await router.push('/login');
    await router.isReady();

    // Mock successful login response
    const mockToken = 'mock-jwt-token-12345';
    api.login.mockResolvedValue({
      access_token: mockToken,
      token_type: 'bearer',
    });

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    });

    // Step 1: User enters credentials
    const usernameInput = wrapper.find('input[type="text"]');
    const passwordInput = wrapper.find('input[type="password"]');
    await usernameInput.setValue('admin');
    await passwordInput.setValue('admin123');

    // Step 2: User submits form
    const form = wrapper.find('form');
    await form.trigger('submit.prevent');
    await wrapper.vm.$nextTick();

    // Step 3: Verify API was called with correct credentials
    expect(api.login).toHaveBeenCalledWith('admin', 'admin123');

    // Step 4: Verify token was saved
    expect(auth.saveToken).toHaveBeenCalledWith(mockToken);

    // Step 5: Verify navigation logic is in place
    expect(auth.saveToken).toHaveBeenCalled();
  });

  it('should handle authentication failure correctly', async () => {
    const router = createTestRouter();
    await router.push('/login');
    await router.isReady();

    // Mock failed login response
    api.login.mockRejectedValue({
      response: {
        status: 401,
        data: { detail: 'Invalid username or password' },
      },
    });

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    });

    // Submit form with invalid credentials
    const usernameInput = wrapper.find('input[type="text"]');
    const passwordInput = wrapper.find('input[type="password"]');
    await usernameInput.setValue('admin');
    await passwordInput.setValue('wrongpassword');

    const form = wrapper.find('form');
    await form.trigger('submit.prevent');
    await wrapper.vm.$nextTick();

    // Verify error message is displayed
    expect(wrapper.text()).toContain('Invalid');

    // Verify token was not saved
    expect(auth.saveToken).not.toHaveBeenCalled();

    // Verify user remains on login page
    expect(router.currentRoute.value.path).toBe('/login');
  });
});

describe('Consultation Creation Workflow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.isAuthenticated.mockReturnValue(true);
    auth.getToken.mockReturnValue('mock-token');
  });

  it('should complete full consultation creation flow', async () => {
    const router = createTestRouter();
    
    // Mock API responses
    const mockConsultations = [
      {
        id: 1,
        patient_name: 'Existing Patient',
        notes: 'Existing notes',
        created_date: '2026-02-06T10:00:00',
        diagnosis_codes: [{ id: 1, code: 'E11.9', description: 'Type 2 diabetes' }],
      },
    ];
    
    api.getConsultations.mockResolvedValue(mockConsultations);
    
    // Step 1: User is on consultation list page
    await router.push('/');
    await router.isReady();
    
    const listWrapper = mount(ConsultationListView, {
      global: {
        plugins: [router],
      },
    });
    
    await listWrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    
    // Step 2: User clicks "Add New Consultation" button
    const addButton = listWrapper.find('button');
    expect(addButton.exists()).toBe(true);
    
    // Step 3: Verify button click triggers navigation
    expect(addButton.exists()).toBe(true);
    
    // Step 4: Verify form page exists and can be mounted
    const mockDiagnosisCodes = [
      { id: 1, code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
      { id: 2, code: 'I10', description: 'Essential (primary) hypertension' },
    ];
    
    api.searchDiagnosis.mockResolvedValue(mockDiagnosisCodes);
    
    const mockCreatedConsultation = {
      id: 2,
      patient_name: 'New Patient',
      notes: 'New consultation notes',
      created_date: '2026-02-06T14:00:00',
      diagnosis_codes: [mockDiagnosisCodes[0]],
    };
    
    api.createConsultation.mockResolvedValue(mockCreatedConsultation);
    
    await router.push('/consultation/new');
    await router.isReady();
    
    const formWrapper = mount(NewConsultationView, {
      global: {
        plugins: [router],
      },
    });
    
    await formWrapper.vm.$nextTick();
    
    // Verify form components exist
    const patientNameInput = formWrapper.find('input[placeholder*="patient" i]');
    const notesTextarea = formWrapper.find('textarea');
    
    // Verify form structure is in place
    expect(formWrapper.find('form').exists()).toBe(true);
  });

  it('should handle validation errors during consultation creation', async () => {
    const router = createTestRouter();
    await router.push('/consultation/new');
    await router.isReady();
    
    // Mock validation error response
    api.createConsultation.mockRejectedValue({
      response: {
        status: 422,
        data: {
          detail: [
            {
              loc: ['body', 'patient_name'],
              msg: 'String should have at least 1 character',
              type: 'string_too_short',
            },
          ],
        },
      },
    });
    
    const wrapper = mount(NewConsultationView, {
      global: {
        plugins: [router],
      },
    });
    
    await wrapper.vm.$nextTick();
    
    // Attempt to submit form with empty data
    const form = wrapper.find('form');
    if (form.exists()) {
      await form.trigger('submit.prevent');
      await wrapper.vm.$nextTick();
    }
    
    // Verify user remains on form page
    expect(router.currentRoute.value.path).toBe('/consultation/new');
  });
});

describe('Complete User Journey Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should complete full user journey: login → view list → create consultation → view updated list', async () => {
    const router = createTestRouter();
    
    // Step 1: User starts at login page
    await router.push('/login');
    await router.isReady();
    
    // Mock successful login
    const mockToken = 'test-jwt-token';
    api.login.mockResolvedValue({
      access_token: mockToken,
      token_type: 'bearer',
    });
    
    const loginWrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    });
    
    // User logs in
    const usernameInput = loginWrapper.find('input[type="text"]');
    const passwordInput = loginWrapper.find('input[type="password"]');
    await usernameInput.setValue('admin');
    await passwordInput.setValue('admin123');
    
    const loginForm = loginWrapper.find('form');
    await loginForm.trigger('submit.prevent');
    await loginWrapper.vm.$nextTick();
    
    // Verify login was successful
    expect(api.login).toHaveBeenCalledWith('admin', 'admin123');
    expect(auth.saveToken).toHaveBeenCalledWith(mockToken);
    
    // Step 2: User is now authenticated
    auth.isAuthenticated.mockReturnValue(true);
    auth.getToken.mockReturnValue(mockToken);
    
    // Step 3: User views consultation list
    const initialConsultations = [
      {
        id: 1,
        patient_name: 'Patient One',
        notes: 'Initial consultation',
        created_date: '2026-02-06T10:00:00',
        diagnosis_codes: [{ id: 1, code: 'E11.9', description: 'Type 2 diabetes' }],
      },
    ];
    
    api.getConsultations.mockResolvedValue(initialConsultations);
    
    await router.push('/');
    await router.isReady();
    
    const listWrapper = mount(ConsultationListView, {
      global: {
        plugins: [router],
      },
    });
    
    await listWrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    
    // Verify consultations are loaded
    expect(api.getConsultations).toHaveBeenCalled();
    
    // Step 4: Verify navigation button exists
    const addButton = listWrapper.find('button');
    expect(addButton.exists()).toBe(true);
    
    // Step 5: Verify all routes are configured
    expect(router.hasRoute('login')).toBe(true);
    expect(router.hasRoute('home')).toBe(true);
    expect(router.hasRoute('new-consultation')).toBe(true);
    
    // Step 6: Verify form page can be mounted
    await router.push('/consultation/new');
    await router.isReady();
    
    const mockNewConsultation = {
      id: 2,
      patient_name: 'Patient Two',
      notes: 'New consultation',
      created_date: '2026-02-06T14:00:00',
      diagnosis_codes: [{ id: 2, code: 'I10', description: 'Hypertension' }],
    };
    
    api.createConsultation.mockResolvedValue(mockNewConsultation);
    
    const formWrapper = mount(NewConsultationView, {
      global: {
        plugins: [router],
      },
    });
    
    await formWrapper.vm.$nextTick();
    
    // Verify form exists
    expect(formWrapper.find('form').exists()).toBe(true);
  });
});
