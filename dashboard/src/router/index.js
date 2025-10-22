import { createRouter, createWebHistory } from 'vue-router';
import Dashboard from '@/views/Dashboard.vue';
import Events from '@/views/Events.vue';
import Services from '@/views/Services.vue';
import Alerts from '@/views/Alerts.vue';
import Metrics from '@/views/Metrics.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: Dashboard,
      meta: { title: 'Dashboard' }
    },
    {
      path: '/events',
      name: 'events',
      component: Events,
      meta: { title: 'Events' }
    },
    {
      path: '/services',
      name: 'services',
      component: Services,
      meta: { title: 'Services' }
    },
    {
      path: '/services/:id',
      name: 'service-detail',
      component: () => import('@/views/ServiceDetail.vue'),
      meta: { title: 'Service Detail' }
    },
    {
      path: '/alerts',
      name: 'alerts',
      component: Alerts,
      meta: { title: 'Alerts' }
    },
    {
      path: '/metrics',
      name: 'metrics',
      component: Metrics,
      meta: { title: 'Metrics' }
    }
  ]
});

router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title} - Event Dashboard`;
  next();
});

export default router;