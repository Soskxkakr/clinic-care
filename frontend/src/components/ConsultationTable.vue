<template>
  <div class="overflow-x-auto">
    <table class="min-w-full bg-white border border-gray-300 rounded-lg shadow-sm">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b">
            Patient Name
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b">
            Date
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b">
            Diagnosis Codes
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b">
            Notes
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="consultation in consultations" :key="consultation.id" class="hover:bg-gray-50">
          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
            {{ consultation.patient_name }}
          </td>
          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
            {{ formatDate(consultation.created_date) }}
          </td>
          <td class="px-6 py-4 text-sm text-gray-600">
            {{ formatDiagnosisCodes(consultation.diagnosis_codes) }}
          </td>
          <td class="px-6 py-4 text-sm text-gray-600">
            <div class="max-w-xs truncate" :title="consultation.notes">
              {{ consultation.notes }}
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
export default {
  name: 'ConsultationTable',
  props: {
    consultations: {
      type: Array,
      required: true,
      default: () => [],
    },
  },
  methods: {
    /**
     * Format date using toLocaleDateString()
     * @param {string} dateString - ISO date string
     * @returns {string} - Formatted date
     */
    formatDate(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    },
    /**
     * Format diagnosis codes as comma-separated list
     * @param {Array} diagnosisCodes - Array of diagnosis code objects
     * @returns {string} - Comma-separated list of codes
     */
    formatDiagnosisCodes(diagnosisCodes) {
      if (!diagnosisCodes || diagnosisCodes.length === 0) {
        return 'None';
      }
      return diagnosisCodes.map(code => `${code.code} - ${code.description}`).join(', ');
    },
  },
};
</script>
