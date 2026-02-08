<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 px-4">
    <div class="max-w-md w-full bg-white rounded-lg shadow-md p-8">
      <h1 class="text-2xl font-bold text-center text-gray-800 mb-6">
        ClinicCare EMR
      </h1>
      <h2 class="text-lg text-center text-gray-600 mb-8">
        Sign in to your account
      </h2>

      <!-- Error message display -->
      <div
        v-if="errorMessage"
        class="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded"
        role="alert"
      >
        {{ errorMessage }}
      </div>

      <!-- Login form -->
      <form @submit.prevent="handleSubmit">
        <div class="mb-4">
          <label for="username" class="block text-gray-700 font-medium mb-2">
            Username
          </label>
          <input
            id="username"
            v-model="username"
            type="text"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your username"
            required
          />
        </div>

        <div class="mb-6">
          <label for="password" class="block text-gray-700 font-medium mb-2">
            Password
          </label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your password"
            required
          />
        </div>

        <button
          type="submit"
          :disabled="isLoading"
          class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {{ isLoading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { login } from '../services/api.js';
import { saveToken } from '../utils/auth.js';

export default {
  name: 'LoginView',
  setup() {
    const router = useRouter();
    const username = ref('');
    const password = ref('');
    const errorMessage = ref('');
    const isLoading = ref(false);

    const handleSubmit = async () => {
      // Clear previous error
      errorMessage.value = '';
      isLoading.value = true;

      try {
        // Call login API
        const response = await login(username.value, password.value);
        
        // Save token to localStorage
        saveToken(response.access_token);
        
        // Navigate to consultation list
        router.push('/');
      } catch (error) {
        if (error.response) {
          if (error.response.status === 401) {
            errorMessage.value = 'Invalid username or password';
          } else if (error.response.data && error.response.data.detail) {
            errorMessage.value = error.response.data.detail;
          } else {
            errorMessage.value = 'An error occurred. Please try again.';
          }
        } else if (error.request) {
          // Request made but no response
          errorMessage.value = 'Unable to connect to server. Please try again.';
        } else {
          // Something else happened
          errorMessage.value = 'An unexpected error occurred.';
        }
      } finally {
        isLoading.value = false;
      }
    };

    return {
      username,
      password,
      errorMessage,
      isLoading,
      handleSubmit,
    };
  },
};
</script>
