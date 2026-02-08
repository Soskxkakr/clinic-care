/**
 * Vue Router configuration with authentication guards
 */

import { createRouter, createWebHistory } from 'vue-router';
import { isAuthenticated } from '../utils/auth.js';

const LoginView = () => import('../views/LoginView.vue');
const ConsultationListView = () => import('../views/ConsultationListView.vue');
const NewConsultationView = () => import('../views/NewConsultationView.vue');

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    name: 'ConsultationList',
    component: ConsultationListView,
    meta: { requiresAuth: true },
  },
  {
    path: '/consultation/new',
    name: 'NewConsultation',
    component: NewConsultationView,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const authenticated = isAuthenticated();

  // If route requires authentication and user is not authenticated
  if (to.meta.requiresAuth && !authenticated) {
    next('/login');
  }
  // If user is authenticated and trying to access login page
  else if (to.path === '/login' && authenticated) {
    next('/');
  }
  // Otherwise, allow navigation
  else {
    next();
  }
});

export default router;
