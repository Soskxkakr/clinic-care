/**
 * Property-based tests for consultation list navigation
 * Feature: clinic-care
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import * as fc from 'fast-check';
import ConsultationListView from '../src/views/ConsultationListView.vue';
import * as api from '../src/services/api.js';

describe('Property 13: New consultation button navigates to form', () => {
  let router;

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    vi.restoreAllMocks();
    
    // Create a fresh router for each test
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'Home', component: { template: '<div>Home</div>' } },
        { path: '/consultation/new', name: 'NewConsultation', component: { template: '<div>New Consultation</div>' } },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should navigate to "/consultation/new" when Add New Consultation button is clicked', async () => {
    /**
     * Feature: clinic-care, Property 13: New consultation button navigates to form
     */
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1, max: 10000 }),
            patient_name: fc.string({ minLength: 1, maxLength: 100 }),
            notes: fc.string({ minLength: 1, maxLength: 500 }),
            created_date: fc.date().map(d => d.toISOString()),
            diagnosis_codes: fc.array(
              fc.record({
                id: fc.integer({ min: 1, max: 1000 }),
                code: fc.string({ minLength: 3, maxLength: 10 }),
                description: fc.string({ minLength: 5, maxLength: 100 }),
              }),
              { minLength: 1, maxLength: 5 }
            ),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        async (consultations) => {
          // Mock the getConsultations API call
          const getConsultationsSpy = vi.spyOn(api, 'getConsultations').mockResolvedValue(consultations);
          
          // Start at home route
          await router.push('/');
          await router.isReady();
          
          // Mount the component
          const wrapper = mount(ConsultationListView, {
            global: {
              plugins: [router],
            },
          });
          
          // Wait for component to mount and fetch consultations
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Verify getConsultations was called
          expect(getConsultationsSpy).toHaveBeenCalled();
          
          // Find and click the "Add New Consultation" button
          const button = wrapper.find('button');
          expect(button.exists()).toBe(true);
          expect(button.text()).toContain('Add New Consultation');
          
          await button.trigger('click');
          
          // Wait for navigation
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Verify navigation to new consultation page
          expect(router.currentRoute.value.path).toBe('/consultation/new');
          
          // Cleanup
          wrapper.unmount();
          getConsultationsSpy.mockRestore();
        }
      ),
      { numRuns: 100, timeout: 10000 }
    );
  }, 15000);

  it('should navigate regardless of consultation list state (empty or populated)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.boolean(),
        async (hasConsultations) => {
          const consultations = hasConsultations
            ? [
                {
                  id: 1,
                  patient_name: 'Test Patient',
                  notes: 'Test notes',
                  created_date: new Date().toISOString(),
                  diagnosis_codes: [
                    { id: 1, code: 'A00.0', description: 'Test diagnosis' },
                  ],
                },
              ]
            : [];
          
          // Mock the getConsultations API call
          const getConsultationsSpy = vi.spyOn(api, 'getConsultations').mockResolvedValue(consultations);
          
          // Start at home route
          await router.push('/');
          await router.isReady();
          
          // Mount the component
          const wrapper = mount(ConsultationListView, {
            global: {
              plugins: [router],
            },
          });
          
          // Wait for component to mount and fetch consultations
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Find and click the button
          const button = wrapper.find('button');
          expect(button.exists()).toBe(true);
          
          await button.trigger('click');
          
          // Wait for navigation
          await wrapper.vm.$nextTick();
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Verify navigation occurred
          expect(router.currentRoute.value.path).toBe('/consultation/new');
          
          // Cleanup
          wrapper.unmount();
          getConsultationsSpy.mockRestore();
        }
      ),
      { numRuns: 100, timeout: 10000 }
    );
  }, 15000);
});
