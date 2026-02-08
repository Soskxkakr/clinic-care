/**
 * Unit tests for DiagnosisSearch component
 * Tests search debouncing, result display, code selection, and code removal
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import DiagnosisSearch from '../src/components/DiagnosisSearch.vue';
import * as api from '../src/services/api.js';

describe('DiagnosisSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Search Debouncing', () => {
    it('should debounce search input with 300ms delay', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera due to Vibrio cholerae' },
      ];
      const searchSpy = vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Type multiple characters quickly
      await input.setValue('A');
      await input.setValue('A0');
      await input.setValue('A00');

      // API should not be called yet
      expect(searchSpy).not.toHaveBeenCalled();

      // Advance timers by 299ms - still should not call
      vi.advanceTimersByTime(299);
      expect(searchSpy).not.toHaveBeenCalled();

      // Advance by 1 more ms (total 300ms)
      vi.advanceTimersByTime(1);
      await wrapper.vm.$nextTick();

      // Now API should be called once with the final value
      expect(searchSpy).toHaveBeenCalledTimes(1);
      expect(searchSpy).toHaveBeenCalledWith('A00');
    });

    it('should cancel previous debounce timer on new input', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      const searchSpy = vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // First input
      await input.setValue('A00');
      vi.advanceTimersByTime(200);

      // Second input before 300ms elapsed
      await input.setValue('B00');
      vi.advanceTimersByTime(200);

      // First search should be cancelled, no API call yet
      expect(searchSpy).not.toHaveBeenCalled();

      // Complete the 300ms for second input
      vi.advanceTimersByTime(100);
      await wrapper.vm.$nextTick();

      // Should only call API once with the latest value
      expect(searchSpy).toHaveBeenCalledTimes(1);
      expect(searchSpy).toHaveBeenCalledWith('B00');
    });

    it('should not search when input is empty', async () => {
      const searchSpy = vi.spyOn(api, 'searchDiagnosis');

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('');
      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();

      expect(searchSpy).not.toHaveBeenCalled();
    });

    it('should not search when input is only whitespace', async () => {
      const searchSpy = vi.spyOn(api, 'searchDiagnosis');

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('   ');
      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();

      expect(searchSpy).not.toHaveBeenCalled();
    });
  });

  describe('Result Display', () => {
    it('should display search results after API call', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera due to Vibrio cholerae' },
        { id: 2, code: 'A00.1', description: 'Cholera due to Vibrio cholerae O1' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('A00.0');
      expect(wrapper.text()).toContain('Cholera due to Vibrio cholerae');
      expect(wrapper.text()).toContain('A00.1');
      expect(wrapper.text()).toContain('Cholera due to Vibrio cholerae O1');
    });

    it('should display "No diagnosis codes found" when no results', async () => {
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue([]);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('INVALID');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('No diagnosis codes found');
    });

    it('should display loading indicator while searching', async () => {
      let resolveSearch;
      const searchPromise = new Promise((resolve) => {
        resolveSearch = resolve;
      });
      vi.spyOn(api, 'searchDiagnosis').mockReturnValue(searchPromise);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('Searching...');

      resolveSearch([]);
      await wrapper.vm.$nextTick();
    });

    it('should clear results when search term is cleared', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Search and get results
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).toContain('A00.0');

      // Clear search
      await input.setValue('');
      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();

      expect(wrapper.text()).not.toContain('A00.0');
    });

    it('should handle API errors gracefully', async () => {
      vi.spyOn(api, 'searchDiagnosis').mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      expect(consoleSpy).toHaveBeenCalled();
      expect(wrapper.vm.searchResults).toEqual([]);

      consoleSpy.mockRestore();
    });
  });

  describe('Code Selection', () => {
    it('should add code to selected list when clicked', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      // Click on the result
      const resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(1);
      expect(wrapper.vm.selectedCodes[0]).toEqual(mockResults[0]);
      expect(wrapper.text()).toContain('Selected Diagnosis Codes');
    });

    it('should clear search term and results after selection', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      const resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.searchTerm).toBe('');
      expect(wrapper.vm.searchResults).toEqual([]);
    });

    it('should not add duplicate codes', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Select code first time
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      let resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(1);

      // Try to select same code again
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      // Should still have only one code
      expect(wrapper.vm.selectedCodes).toHaveLength(1);
    });

    it('should support multiple code selection', async () => {
      const mockResults1 = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      const mockResults2 = [
        { id: 2, code: 'B00.0', description: 'Herpes' },
      ];
      const searchSpy = vi.spyOn(api, 'searchDiagnosis')
        .mockResolvedValueOnce(mockResults1)
        .mockResolvedValueOnce(mockResults2);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Select first code
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      let resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      // Select second code
      await input.setValue('B00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(2);
      expect(wrapper.vm.selectedCodes[0].code).toBe('A00.0');
      expect(wrapper.vm.selectedCodes[1].code).toBe('B00.0');
    });

    it('should emit update event when codes are selected', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      const resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      const emitted = wrapper.emitted('update:selectedCodes');
      expect(emitted).toBeTruthy();
      expect(emitted[0][0]).toEqual([mockResults[0]]);
    });
  });

  describe('Code Removal', () => {
    it('should remove code when remove button is clicked', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Select a code
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      const resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(1);

      // Remove the code
      const removeButton = wrapper.find('button[aria-label="Remove diagnosis code"]');
      await removeButton.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(0);
    });

    it('should emit update event when code is removed', async () => {
      const mockResults = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      vi.spyOn(api, 'searchDiagnosis').mockResolvedValue(mockResults);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Select a code
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      const resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      // Clear previous emits
      wrapper.emitted('update:selectedCodes').length = 0;

      // Remove the code
      const removeButton = wrapper.find('button[aria-label="Remove diagnosis code"]');
      await removeButton.trigger('click');
      await wrapper.vm.$nextTick();

      const emitted = wrapper.emitted('update:selectedCodes');
      expect(emitted).toBeTruthy();
      expect(emitted[0][0]).toEqual([]);
    });

    it('should remove only the specified code when multiple are selected', async () => {
      const mockResults1 = [
        { id: 1, code: 'A00.0', description: 'Cholera' },
      ];
      const mockResults2 = [
        { id: 2, code: 'B00.0', description: 'Herpes' },
      ];
      vi.spyOn(api, 'searchDiagnosis')
        .mockResolvedValueOnce(mockResults1)
        .mockResolvedValueOnce(mockResults2);

      const wrapper = mount(DiagnosisSearch);
      const input = wrapper.find('#diagnosis-search');

      // Select first code
      await input.setValue('A00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      let resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      // Select second code
      await input.setValue('B00');
      vi.advanceTimersByTime(300);
      await vi.runAllTimersAsync();
      await wrapper.vm.$nextTick();

      resultItem = wrapper.find('li');
      await resultItem.trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(2);

      // Remove first code
      const removeButtons = wrapper.findAll('button[aria-label="Remove diagnosis code"]');
      await removeButtons[0].trigger('click');
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.selectedCodes).toHaveLength(1);
      expect(wrapper.vm.selectedCodes[0].code).toBe('B00.0');
    });
  });
});
