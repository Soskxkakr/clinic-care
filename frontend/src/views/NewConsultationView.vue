<template>
  <div class="min-h-screen bg-gray-100 py-8 px-4">
    <div class="max-w-3xl mx-auto">
      <div class="bg-white rounded-lg shadow-md p-8">
        <h1 class="text-2xl font-bold text-gray-800 mb-6">
          New Consultation
        </h1>

        <!-- Error message display -->
        <div
          v-if="errorMessage"
          class="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded"
          role="alert"
        >
          {{ errorMessage }}
        </div>

        <!-- Validation errors display -->
        <div
          v-if="validationErrors.length > 0"
          class="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded"
          role="alert"
        >
          <p class="font-medium mb-2">Please correct the following errors:</p>
          <ul class="list-disc list-inside">
            <li v-for="(error, index) in validationErrors" :key="index">
              {{ error }}
            </li>
          </ul>
        </div>

        <!-- Consultation form -->
        <form @submit.prevent="handleSubmit">
          <!-- Patient Name field -->
          <div class="mb-4">
            <label for="patient-name" class="block text-gray-700 font-medium mb-2">
              Patient Name <span class="text-red-600">*</span>
            </label>
            <input
              id="patient-name"
              v-model="patientName"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter patient name"
              required
            />
          </div>

          <!-- Notes field -->
          <div class="mb-4">
            <label for="notes" class="block text-gray-700 font-medium mb-2">
              Consultation Notes <span class="text-red-600">*</span>
            </label>
            <textarea
              id="notes"
              v-model="notes"
              rows="6"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter consultation notes..."
              required
            ></textarea>
          </div>

          <!-- Diagnosis Search Component -->
          <DiagnosisSearch @update:selectedCodes="handleCodesUpdate" />

          <!-- Form actions -->
          <div class="flex gap-4 mt-6">
            <button
              type="submit"
              :disabled="isLoading || selectedDiagnosisCodes.length === 0"
              class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {{ isLoading ? 'Saving...' : 'Save Consultation' }}
            </button>
            <button
              type="button"
              @click="handleCancel"
              class="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Cancel
            </button>
          </div>

          <!-- Validation hint -->
          <p
            v-if="selectedDiagnosisCodes.length === 0"
            class="mt-2 text-sm text-gray-600"
          >
            Please select at least one diagnosis code to save the consultation.
          </p>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import DiagnosisSearch from '../components/DiagnosisSearch.vue';
import { createConsultation } from '../services/api.js';

export default {
  name: 'NewConsultationView',
  components: {
    DiagnosisSearch,
  },
  setup() {
    const router = useRouter();
    const patientName = ref('');
    const notes = ref('');
    const selectedDiagnosisCodes = ref([]);
    const errorMessage = ref('');
    const validationErrors = ref([]);
    const isLoading = ref(false);

    // Handle diagnosis codes update from child component
    const handleCodesUpdate = (codes) => {
      selectedDiagnosisCodes.value = codes;
    };

    // Handle form submission
    const handleSubmit = async () => {
      // Clear previous errors
      errorMessage.value = '';
      validationErrors.value = [];

      // Client-side validation
      if (!patientName.value.trim()) {
        validationErrors.value.push('Patient name is required');
      }
      if (!notes.value.trim()) {
        validationErrors.value.push('Consultation notes are required');
      }
      if (selectedDiagnosisCodes.value.length === 0) {
        validationErrors.value.push('At least one diagnosis code is required');
      }

      if (validationErrors.value.length > 0) {
        return;
      }

      isLoading.value = true;

      try {
        // Prepare consultation data
        const consultationData = {
          patient_name: patientName.value.trim(),
          notes: notes.value.trim(),
          diagnosis_code_ids: selectedDiagnosisCodes.value.map((code) => code.id),
        };

        // Call API to create consultation
        await createConsultation(consultationData);

        // Navigate to consultation list on success
        router.push('/');
      } catch (error) {
        if (error.response) {
          if (error.response.status === 422) {
            const detail = error.response.data.detail;
            if (Array.isArray(detail)) {
              // Pydantic validation errors
              validationErrors.value = detail.map((err) => {
                const field = err.loc.join(' > ');
                return `${field}: ${err.msg}`;
              });
            } else if (typeof detail === 'string') {
              validationErrors.value = [detail];
            } else {
              validationErrors.value = ['Validation error occurred'];
            }
          } else if (error.response.status === 400) {
            // Bad request (e.g., invalid diagnosis code IDs)
            errorMessage.value = error.response.data.detail || 'Invalid request data';
          } else if (error.response.data && error.response.data.detail) {
            errorMessage.value = error.response.data.detail;
          } else {
            errorMessage.value = 'An error occurred while saving the consultation';
          }
        } else if (error.request) {
          errorMessage.value = 'Unable to connect to server. Please try again.';
        } else {
          errorMessage.value = 'An unexpected error occurred';
        }
      } finally {
        isLoading.value = false;
      }
    };

    const handleCancel = () => {
      router.push('/');
    };

    return {
      patientName,
      notes,
      selectedDiagnosisCodes,
      errorMessage,
      validationErrors,
      isLoading,
      handleCodesUpdate,
      handleSubmit,
      handleCancel,
    };
  },
};
</script>
