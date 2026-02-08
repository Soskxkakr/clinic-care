<template>
  <div class="min-h-screen bg-gray-100 py-8 px-4">
    <div class="max-w-7xl mx-auto">

      <!-- Header with title and button -->
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-3xl font-bold text-gray-800">Consultations</h1>
        <button
          @click="navigateToNewConsultation"
          class="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          Add New Consultation
        </button>
      </div>

      <!-- Loading state -->
      <div v-if="isLoading" class="bg-white rounded-lg shadow-md p-8 text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p class="mt-4 text-gray-600">Loading consultations...</p>
      </div>

      <!-- Error state -->
      <div
        v-else-if="errorMessage"
        class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg"
        role="alert"
      >
        <p class="font-bold">Error</p>
        <p>{{ errorMessage }}</p>
      </div>

      <!-- Empty state -->
      <div
        v-else-if="consultations.length === 0"
        class="bg-white rounded-lg shadow-md p-8 text-center"
      >
        <p class="text-gray-600 text-lg mb-4">No consultations found</p>
        <p class="text-gray-500">Click "Add New Consultation" to create your first consultation.</p>
      </div>

      <!-- Consultation table -->
      <div v-else class="bg-white rounded-lg shadow-md overflow-hidden">
        <ConsultationTable :consultations="consultations" />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getConsultations } from '../services/api.js';
import ConsultationTable from '../components/ConsultationTable.vue';

export default {
  name: 'ConsultationListView',
  components: {
    ConsultationTable,
  },
  setup() {
    const router = useRouter();
    const consultations = ref([]);
    const isLoading = ref(false);
    const errorMessage = ref('');

    const fetchConsultations = async () => {
      isLoading.value = true;
      errorMessage.value = '';

      try {
        const data = await getConsultations();
        consultations.value = data;
      } catch (error) {
        if (error.response) {
          errorMessage.value = error.response.data?.detail || 'Failed to load consultations';
        } else if (error.request) {
          errorMessage.value = 'Unable to connect to server. Please try again.';
        } else {
          errorMessage.value = 'An unexpected error occurred.';
        }
      } finally {
        isLoading.value = false;
      }
    };

    const navigateToNewConsultation = () => {
      router.push('/consultation/new');
    };

    // Fetch consultations on component mount
    onMounted(() => {
      fetchConsultations();
    });

    return {
      consultations,
      isLoading,
      errorMessage,
      navigateToNewConsultation,
    };
  },
};
</script>
