<template>
  <div class="diagnosis-search">
    <div class="mb-4">
      <label for="diagnosis-search" class="block text-gray-700 font-medium mb-2">
        Search Diagnosis Codes
      </label>
      <input
        id="diagnosis-search"
        v-model="searchTerm"
        type="text"
        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Search by code or description..."
        @input="handleSearchInput"
      />
    </div>

    <!-- Search results -->
    <div
      v-if="searchResults.length > 0 && searchTerm.length > 0"
      class="mb-4 border border-gray-300 rounded-md max-h-48 overflow-y-auto"
    >
      <ul class="divide-y divide-gray-200">
        <li
          v-for="code in searchResults"
          :key="code.id"
          class="p-3 hover:bg-gray-50 cursor-pointer"
          @click="selectCode(code)"
        >
          <div class="font-medium text-gray-900">{{ code.code }}</div>
          <div class="text-sm text-gray-600">{{ code.description }}</div>
        </li>
      </ul>
    </div>

    <!-- No results message -->
    <div
      v-if="searchTerm.length > 0 && searchResults.length === 0 && !isSearching"
      class="mb-4 p-3 text-gray-600 text-sm"
    >
      No diagnosis codes found
    </div>

    <!-- Loading indicator -->
    <div
      v-if="isSearching"
      class="mb-4 p-3 text-gray-600 text-sm"
    >
      Searching...
    </div>

    <!-- Selected codes -->
    <div v-if="selectedCodes.length > 0" class="mb-4">
      <label class="block text-gray-700 font-medium mb-2">
        Selected Diagnosis Codes
      </label>
      <div class="space-y-2">
        <div
          v-for="code in selectedCodes"
          :key="code.id"
          class="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-md"
        >
          <div class="flex-1">
            <div class="font-medium text-gray-900">{{ code.code }}</div>
            <div class="text-sm text-gray-600">{{ code.description }}</div>
          </div>
          <button
            type="button"
            class="ml-3 text-red-600 hover:text-red-800 focus:outline-none"
            @click="removeCode(code.id)"
            aria-label="Remove diagnosis code"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, watch } from 'vue';
import { searchDiagnosis } from '../services/api.js';

export default {
  name: 'DiagnosisSearch',
  emits: ['update:selectedCodes'],
  setup(props, { emit }) {
    const searchTerm = ref('');
    const searchResults = ref([]);
    const selectedCodes = ref([]);
    const isSearching = ref(false);
    let debounceTimeout = null;

    // Debounced search function
    const performSearch = async () => {
      if (searchTerm.value.trim().length === 0) {
        searchResults.value = [];
        isSearching.value = false;
        return;
      }

      isSearching.value = true;
      try {
        const results = await searchDiagnosis(searchTerm.value.trim());
        searchResults.value = results;
      } catch (error) {
        console.error('Error searching diagnosis codes:', error);
        searchResults.value = [];
      } finally {
        isSearching.value = false;
      }
    };

    // Handle search input with debouncing
    const handleSearchInput = () => {
      // Clear previous timeout
      if (debounceTimeout) {
        clearTimeout(debounceTimeout);
      }

      // Set new timeout for 300ms
      debounceTimeout = setTimeout(() => {
        performSearch();
      }, 300);
    };

    // Select a diagnosis code
    const selectCode = (code) => {
      // Check if code is already selected
      const isAlreadySelected = selectedCodes.value.some(
        (selected) => selected.id === code.id
      );

      if (!isAlreadySelected) {
        selectedCodes.value.push(code);
        // Clear search
        searchTerm.value = '';
        searchResults.value = [];
      }
    };

    // Remove a selected code
    const removeCode = (codeId) => {
      selectedCodes.value = selectedCodes.value.filter(
        (code) => code.id !== codeId
      );
    };

    // Watch selectedCodes and emit changes to parent
    watch(
      selectedCodes,
      (newValue) => {
        emit('update:selectedCodes', newValue);
      },
      { deep: true }
    );

    return {
      searchTerm,
      searchResults,
      selectedCodes,
      isSearching,
      handleSearchInput,
      selectCode,
      removeCode,
    };
  },
};
</script>
