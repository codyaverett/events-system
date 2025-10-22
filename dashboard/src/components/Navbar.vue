<template>
  <nav class="bg-white dark:bg-dark-800 shadow-md">
    <div class="container mx-auto px-4">
      <div class="flex items-center justify-between h-16">
        <!-- Logo and brand -->
        <div class="flex items-center">
          <div class="flex-shrink-0 flex items-center">
            <svg class="h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span class="ml-2 text-xl font-bold text-dark-900 dark:text-white">
              Event Dashboard
            </span>
          </div>
          
          <!-- Navigation links -->
          <div class="hidden md:block ml-10">
            <div class="flex items-baseline space-x-4">
              <RouterLink
                v-for="item in navigation"
                :key="item.name"
                :to="item.path"
                class="nav-link"
                :class="{ 'nav-link-active': isActive(item.path) }"
              >
                <component :is="item.icon" class="h-5 w-5 mr-1.5" />
                {{ item.name }}
              </RouterLink>
            </div>
          </div>
        </div>

        <!-- Right side items -->
        <div class="flex items-center space-x-4">
          <!-- Connection status -->
          <div class="flex items-center">
            <div 
              class="h-2 w-2 rounded-full mr-2"
              :class="wsStore.connected ? 'bg-success-500 animate-pulse' : 'bg-danger-500'"
            ></div>
            <span class="text-sm text-dark-600 dark:text-dark-400">
              {{ wsStore.connected ? 'Connected' : 'Disconnected' }}
            </span>
          </div>

          <!-- Statistics badges -->
          <div class="flex items-center space-x-3">
            <Badge 
              :count="serviceStore.unhealthyServices.length"
              type="danger"
              label="Issues"
            />
            <Badge 
              :count="alertStore.activeAlertCount"
              type="warning"
              label="Alerts"
            />
          </div>

          <!-- Theme toggle -->
          <button
            @click="toggleDarkMode"
            class="p-2 rounded-md text-dark-600 hover:bg-dark-100 dark:text-dark-400 dark:hover:bg-dark-700"
          >
            <SunIcon v-if="!isDark" class="h-5 w-5" />
            <MoonIcon v-else class="h-5 w-5" />
          </button>
        </div>

        <!-- Mobile menu button -->
        <div class="md:hidden">
          <button
            @click="mobileMenuOpen = !mobileMenuOpen"
            class="inline-flex items-center justify-center p-2 rounded-md text-dark-600 hover:bg-dark-100 dark:text-dark-400 dark:hover:bg-dark-700"
          >
            <Bars3Icon v-if="!mobileMenuOpen" class="h-6 w-6" />
            <XMarkIcon v-else class="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile menu -->
    <div v-if="mobileMenuOpen" class="md:hidden bg-white dark:bg-dark-800 border-t dark:border-dark-700">
      <div class="px-2 pt-2 pb-3 space-y-1">
        <RouterLink
          v-for="item in navigation"
          :key="item.name"
          :to="item.path"
          class="mobile-nav-link"
          :class="{ 'mobile-nav-link-active': isActive(item.path) }"
          @click="mobileMenuOpen = false"
        >
          <component :is="item.icon" class="h-5 w-5 mr-2" />
          {{ item.name }}
        </RouterLink>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useWebSocketStore } from '@/stores/websocket';
import { useServiceStore } from '@/stores/services';
import { useAlertStore } from '@/stores/alerts';
import Badge from './Badge.vue';
import { 
  HomeIcon, 
  ChartBarIcon, 
  ServerIcon, 
  ExclamationTriangleIcon,
  ChartPieIcon,
  Bars3Icon,
  XMarkIcon,
  SunIcon,
  MoonIcon
} from '@heroicons/vue/24/outline';

const route = useRoute();
const wsStore = useWebSocketStore();
const serviceStore = useServiceStore();
const alertStore = useAlertStore();

const mobileMenuOpen = ref(false);
const isDark = ref(false);

const navigation = [
  { name: 'Dashboard', path: '/', icon: HomeIcon },
  { name: 'Events', path: '/events', icon: ChartBarIcon },
  { name: 'Services', path: '/services', icon: ServerIcon },
  { name: 'Alerts', path: '/alerts', icon: ExclamationTriangleIcon },
  { name: 'Metrics', path: '/metrics', icon: ChartPieIcon },
];

const isActive = (path) => {
  return route.path === path || route.path.startsWith(path + '/');
};

const toggleDarkMode = () => {
  isDark.value = !isDark.value;
  document.documentElement.classList.toggle('dark');
};
</script>

<style scoped>
.nav-link {
  @apply inline-flex items-center px-3 py-2 rounded-md text-sm font-medium text-dark-700 hover:bg-dark-100 hover:text-primary-600 dark:text-dark-300 dark:hover:bg-dark-700 dark:hover:text-primary-400 transition-colors;
}

.nav-link-active {
  @apply bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300;
}

.mobile-nav-link {
  @apply flex items-center px-3 py-2 rounded-md text-base font-medium text-dark-700 hover:bg-dark-100 hover:text-primary-600 dark:text-dark-300 dark:hover:bg-dark-700 dark:hover:text-primary-400;
}

.mobile-nav-link-active {
  @apply bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300;
}
</style>