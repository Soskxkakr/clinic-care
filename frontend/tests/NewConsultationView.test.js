/**
 * Unit tests for NewConsultationView component
 * Tests form validation, error display, successful submission, and navigation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import NewConsultationView from '../src/views/NewConsultationView.vue';
import DiagnosisSearch from '../src/components/DiagnosisSearch.vue';
import * as api from '../src/services/api.js';

describe('NewConsultationView', () => {
  let router;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create a fresh router for each test
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'Home', component: { template: '<div>Home</div>' } },
        { path: '/consultation/new', name: 'NewConsultation', component: NewConsultationView },
      ],
    });
  });

  describe('Form Validation', () => {
    it('should render form with patient name and notes fields', () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.find('#patient-name').exists()).toBe(true);
      expect(wrapper.find('#notes').exists()).toBe(true);
      expect(wrapper.find('button[type="submit"]').exists()).toBe(true);
    });

    it('should have required attributes on input fields', () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      const patientNameInput = wrapper.find('#patient-name');
      const notesInput = wrapper.find('#notes');

      expect(patientNameInput.attributes('required')).toBeDefined();
      expect(notesInput.attributes('required')).toBeDefined();
    });

    it('should update form data when user types', async () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient has fever');

      expect(wrapper.vm.patientName).toBe('John Doe');
      expect(wrapper.vm.notes).toBe('Patient has fever');
    });

    it('should render DiagnosisSearch component', () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.findComponent(DiagnosisSearch).exists()).toBe(true);
    });

    it('should display validation hint when no diagnosis codes selected', () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.text()).toContain('Please select at least one diagnosis code');
    });

    it('should disable submit button when no diagnosis codes selected', () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      const submitButton = wrapper.find('button[type="submit"]');
      expect(submitButton.attributes('disabled')).toBeDefined();
    });

    it('should enable submit button when diagnosis codes are selected', async () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Simulate diagnosis codes being selected
      wrapper.vm.selectedDiagnosisCodes = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      await wrapper.vm.$nextTick();

      const submitButton = wrapper.find('button[type="submit"]');
      expect(submitButton.attributes('disabled')).toBeUndefined();
    });

    it('should show client-side validation errors for empty fields', async () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Try to submit with empty fields
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.validationErrors).toContain('Patient name is required');
      expect(wrapper.vm.validationErrors).toContain('Consultation notes are required');
      expect(wrapper.vm.validationErrors).toContain('At least one diagnosis code is required');
    });

    it('should not submit when validation fails', async () => {
      const createSpy = vi.spyOn(api, 'createConsultation');

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Try to submit with empty fields
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(createSpy).not.toHaveBeenCalled();
    });
  });

  describe('Error Display', () => {
    it('should display validation errors from 422 response', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        response: {
          status: 422,
          data: {
            detail: [
              { loc: ['body', 'patient_name'], msg: 'field required', type: 'value_error.missing' },
              { loc: ['body', 'notes'], msg: 'field required', type: 'value_error.missing' },
            ],
          },
        },
      });

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with valid data
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Please correct the following errors');
      expect(wrapper.text()).toContain('body > patient_name: field required');
      expect(wrapper.text()).toContain('body > notes: field required');
    });

    it('should display error message for 400 response', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        response: {
          status: 400,
          data: {
            detail: 'Invalid diagnosis code IDs: [999]',
          },
        },
      });

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with valid data
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 999, code: 'INVALID', description: 'Invalid' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Invalid diagnosis code IDs: [999]');
    });

    it('should display error message for network failure', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        request: {},
      });

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with valid data
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Unable to connect to server');
    });

    it('should display generic error message for unexpected errors', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue(new Error('Unexpected error'));

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with valid data
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('An unexpected error occurred');
    });

    it('should handle 422 response with string detail', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        response: {
          status: 422,
          data: {
            detail: 'Validation error',
          },
        },
      });

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with valid data
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.validationErrors).toContain('Validation error');
    });
  });

  describe('Successful Submission', () => {
    it('should call createConsultation API with correct data', async () => {
      const createSpy = vi.spyOn(api, 'createConsultation').mockResolvedValue({
        id: 1,
        patient_name: 'John Doe',
        notes: 'Patient has fever',
        diagnosis_codes: [{ id: 1, code: 'A00.0', description: 'Cholera' }],
      });

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient has fever');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(createSpy).toHaveBeenCalledWith({
        patient_name: 'John Doe',
        notes: 'Patient has fever',
        diagnosis_code_ids: [1],
      });
    });

    it('should trim whitespace from patient name and notes', async () => {
      const createSpy = vi.spyOn(api, 'createConsultation').mockResolvedValue({});

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with whitespace
      await wrapper.find('#patient-name').setValue('  John Doe  ');
      await wrapper.find('#notes').setValue('  Patient notes  ');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(createSpy).toHaveBeenCalledWith({
        patient_name: 'John Doe',
        notes: 'Patient notes',
        diagnosis_code_ids: [1],
      });
    });

    it('should handle multiple diagnosis codes', async () => {
      const createSpy = vi.spyOn(api, 'createConsultation').mockResolvedValue({});

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form with multiple codes
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
        { id: 2, code: 'B00.0', description: 'Herpes' },
      ];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(createSpy).toHaveBeenCalledWith({
        patient_name: 'John Doe',
        notes: 'Patient notes',
        diagnosis_code_ids: [1, 2],
      });
    });

    it('should show loading state during submission', async () => {
      let resolveCreate;
      const createPromise = new Promise((resolve) => {
        resolveCreate = resolve;
      });
      vi.spyOn(api, 'createConsultation').mockReturnValue(createPromise);

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toBe(true);
      expect(wrapper.find('button[type="submit"]').text()).toContain('Saving...');
      expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined();

      resolveCreate({});
      await wrapper.vm.$nextTick();
    });

    it('should reset loading state after submission completes', async () => {
      vi.spyOn(api, 'createConsultation').mockResolvedValue({});

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should reset loading state after submission fails', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        response: {
          status: 400,
          data: { detail: 'Error' },
        },
      });

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toBe(false);
    });
  });

  describe('Navigation on Success', () => {
    it('should navigate to "/" after successful submission', async () => {
      vi.spyOn(api, 'createConsultation').mockResolvedValue({
        id: 1,
        patient_name: 'John Doe',
        notes: 'Patient notes',
      });

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(router.currentRoute.value.path).toBe('/');
    });

    it('should not navigate on submission failure', async () => {
      vi.spyOn(api, 'createConsultation').mockRejectedValue({
        response: {
          status: 400,
          data: { detail: 'Error' },
        },
      });

      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Fill form
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.vm.$nextTick();

      // Submit form
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(router.currentRoute.value.path).toBe('/consultation/new');
    });

    it('should navigate to "/" when cancel button is clicked', async () => {
      await router.push('/consultation/new');
      await router.isReady();

      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Click cancel button
      const cancelButton = wrapper.findAll('button[type="button"]')[0];
      await cancelButton.trigger('click');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(router.currentRoute.value.path).toBe('/');
    });
  });

  describe('Diagnosis Code Integration', () => {
    it('should update selectedDiagnosisCodes when DiagnosisSearch emits update', async () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      const diagnosisSearch = wrapper.findComponent(DiagnosisSearch);
      const mockCodes = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];

      // Emit update event from DiagnosisSearch
      await diagnosisSearch.vm.$emit('update:selectedCodes', mockCodes);
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedDiagnosisCodes).toEqual(mockCodes);
    });

    it('should clear validation errors when diagnosis codes are selected', async () => {
      const wrapper = mount(NewConsultationView, {
        global: {
          plugins: [router],
        },
      });

      // Try to submit with no codes
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.validationErrors.length).toBeGreaterThan(0);

      // Now add codes
      wrapper.vm.selectedDiagnosisCodes = [{ id: 1, code: 'A00.0', description: 'Cholera' }];
      await wrapper.find('#patient-name').setValue('John Doe');
      await wrapper.find('#notes').setValue('Patient notes');
      await wrapper.vm.$nextTick();

      // Submit again
      vi.spyOn(api, 'createConsultation').mockResolvedValue({});
      await wrapper.find('form').trigger('submit.prevent');
      await wrapper.vm.$nextTick();

      // Errors should be cleared
      expect(wrapper.vm.validationErrors).toEqual([]);
    });
  });
});
