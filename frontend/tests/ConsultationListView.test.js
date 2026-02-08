/**
 * Unit tests for ConsultationListView component
 * Tests loading state, empty consultation list, consultation display, and button navigation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import ConsultationListView from '../src/views/ConsultationListView.vue';
import ConsultationTable from '../src/components/ConsultationTable.vue';
import * as api from '../src/services/api.js';

describe('ConsultationListView', () => {
  let router;

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    
    // Create a fresh router for each test
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'Home', component: { template: '<div>Home</div>' } },
        { path: '/consultation/new', name: 'NewConsultation', component: { template: '<div>New Consultation</div>' } },
      ],
    });
  });

  describe('Loading State', () => {
    it('should display loading indicator while fetching consultations', async () => {
      let resolveGetConsultations;
      const consultationsPromise = new Promise((resolve) => {
        resolveGetConsultations = resolve;
      });

      vi.spyOn(api, 'getConsultations').mockReturnValue(consultationsPromise);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toBe(true);
      expect(wrapper.text()).toContain('Loading consultations...');
      expect(wrapper.find('.animate-spin').exists()).toBe(true);

      resolveGetConsultations([]);
      await wrapper.vm.$nextTick();
    });

    it('should hide loading indicator after consultations are fetched', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([
        {
          id: 1,
          patient_name: 'John Doe',
          notes: 'Test notes',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [
            { id: 1, code: 'A00.0', description: 'Cholera' },
          ],
        },
      ]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.text()).not.toContain('Loading consultations...');
    });

    it('should call getConsultations on component mount', async () => {
      const getConsultationsSpy = vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();

      expect(getConsultationsSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Empty Consultation List', () => {
    it('should display empty state message when no consultations exist', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.text()).toContain('No consultations found');
      expect(wrapper.text()).toContain('Click "Add New Consultation" to create your first consultation.');
    });

    it('should not display ConsultationTable when list is empty', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.findComponent(ConsultationTable).exists()).toBe(false);
    });

    it('should still display "Add New Consultation" button when list is empty', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      const button = wrapper.find('button');
      expect(button.exists()).toBe(true);
      expect(button.text()).toContain('Add New Consultation');
    });
  });

  describe('Consultation Display', () => {
    it('should display ConsultationTable when consultations exist', async () => {
      const mockConsultations = [
        {
          id: 1,
          patient_name: 'John Doe',
          notes: 'Patient has fever',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [
            { id: 1, code: 'A00.0', description: 'Cholera' },
          ],
        },
      ];

      vi.spyOn(api, 'getConsultations').mockResolvedValue(mockConsultations);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.findComponent(ConsultationTable).exists()).toBe(true);
      expect(wrapper.vm.consultations).toEqual(mockConsultations);
    });

    it('should pass consultations array to ConsultationTable component', async () => {
      const mockConsultations = [
        {
          id: 1,
          patient_name: 'John Doe',
          notes: 'Test notes',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [
            { id: 1, code: 'A00.0', description: 'Cholera' },
          ],
        },
        {
          id: 2,
          patient_name: 'Jane Smith',
          notes: 'Follow-up visit',
          created_date: '2024-01-16T14:30:00Z',
          diagnosis_codes: [
            { id: 2, code: 'B00.0', description: 'Herpes' },
          ],
        },
      ];

      vi.spyOn(api, 'getConsultations').mockResolvedValue(mockConsultations);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      const table = wrapper.findComponent(ConsultationTable);
      expect(table.props('consultations')).toEqual(mockConsultations);
    });

    it('should display multiple consultations', async () => {
      const mockConsultations = [
        {
          id: 1,
          patient_name: 'Patient One',
          notes: 'Notes one',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [{ id: 1, code: 'A00.0', description: 'Diagnosis 1' }],
        },
        {
          id: 2,
          patient_name: 'Patient Two',
          notes: 'Notes two',
          created_date: '2024-01-16T10:00:00Z',
          diagnosis_codes: [{ id: 2, code: 'B00.0', description: 'Diagnosis 2' }],
        },
        {
          id: 3,
          patient_name: 'Patient Three',
          notes: 'Notes three',
          created_date: '2024-01-17T10:00:00Z',
          diagnosis_codes: [{ id: 3, code: 'C00.0', description: 'Diagnosis 3' }],
        },
      ];

      vi.spyOn(api, 'getConsultations').mockResolvedValue(mockConsultations);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.vm.consultations).toHaveLength(3);
      expect(wrapper.findComponent(ConsultationTable).exists()).toBe(true);
    });

    it('should not display empty state when consultations exist', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([
        {
          id: 1,
          patient_name: 'John Doe',
          notes: 'Test notes',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [{ id: 1, code: 'A00.0', description: 'Cholera' }],
        },
      ]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.text()).not.toContain('No consultations found');
    });
  });

  describe('Button Navigation', () => {
    it('should navigate to /consultation/new when button is clicked', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      const button = wrapper.find('button');
      await button.trigger('click');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(router.currentRoute.value.path).toBe('/consultation/new');
    });

    it('should display "Add New Consultation" button text', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();

      const button = wrapper.find('button');
      expect(button.text()).toBe('Add New Consultation');
    });

    it('should navigate from consultation list with data', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([
        {
          id: 1,
          patient_name: 'John Doe',
          notes: 'Test notes',
          created_date: '2024-01-15T10:00:00Z',
          diagnosis_codes: [{ id: 1, code: 'A00.0', description: 'Cholera' }],
        },
      ]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      const button = wrapper.find('button');
      await button.trigger('click');
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(router.currentRoute.value.path).toBe('/consultation/new');
    });
  });

  describe('Error Handling', () => {
    it('should display error message when API call fails', async () => {
      vi.spyOn(api, 'getConsultations').mockRejectedValue({
        response: {
          status: 500,
          data: { detail: 'Internal server error' },
        },
      });

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.text()).toContain('Error');
      expect(wrapper.text()).toContain('Internal server error');
    });

    it('should display network error message when request fails', async () => {
      vi.spyOn(api, 'getConsultations').mockRejectedValue({
        request: {},
      });

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.text()).toContain('Unable to connect to server');
    });

    it('should display generic error message for unexpected errors', async () => {
      vi.spyOn(api, 'getConsultations').mockRejectedValue(new Error('Unexpected error'));

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.text()).toContain('An unexpected error occurred');
    });

    it('should not display ConsultationTable when error occurs', async () => {
      vi.spyOn(api, 'getConsultations').mockRejectedValue({
        response: {
          status: 500,
          data: { detail: 'Server error' },
        },
      });

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.findComponent(ConsultationTable).exists()).toBe(false);
    });

    it('should hide loading indicator when error occurs', async () => {
      vi.spyOn(api, 'getConsultations').mockRejectedValue({
        response: {
          status: 500,
          data: { detail: 'Server error' },
        },
      });

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.text()).not.toContain('Loading consultations...');
    });
  });

  describe('Component Structure', () => {
    it('should render page title', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Consultations');
    });

    it('should have proper layout structure', async () => {
      vi.spyOn(api, 'getConsultations').mockResolvedValue([]);

      await router.push('/');
      await router.isReady();

      const wrapper = mount(ConsultationListView, {
        global: {
          plugins: [router],
        },
      });

      await wrapper.vm.$nextTick();

      expect(wrapper.find('.min-h-screen').exists()).toBe(true);
      expect(wrapper.find('.max-w-7xl').exists()).toBe(true);
    });
  });
});
