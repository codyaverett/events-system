<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold">Services</h1>
      <div class="text-sm text-gray-600">
        Total: {{ serviceStore.services.length }} services
      </div>
    </div>

    <!-- Health Overview -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-green-600">
            {{ serviceStore.healthyServices.length }}
          </div>
          <div class="text-sm text-gray-600">Healthy</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-yellow-600">
            {{ serviceStore.servicesByStatus.degraded?.length || 0 }}
          </div>
          <div class="text-sm text-gray-600">Degraded</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-red-600">
            {{ serviceStore.servicesByStatus.down?.length || 0 }}
          </div>
          <div class="text-sm text-gray-600">Down</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-gray-600">
            {{ serviceStore.servicesByStatus.unknown?.length || 0 }}
          </div>
          <div class="text-sm text-gray-600">Unknown</div>
        </div>
      </div>
    </div>

    <!-- Services Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="service in serviceStore.services" :key="service.id" class="card">
        <div class="card-body">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="text-lg font-semibold">{{ service.display_name }}</h3>
              <p class="text-sm text-gray-600">{{ service.name }}</p>
            </div>
            <span :class="`status-badge status-${service.status}`">
              {{ service.status }}
            </span>
          </div>
          <p class="text-sm text-gray-600 mt-2">{{ service.description }}</p>
          <div class="mt-4 space-y-1 text-sm">
            <div>Events (1h): {{ service.events_last_hour || 0 }}</div>
            <div>Active Alerts: {{ service.active_alerts || 0 }}</div>
            <div>Last Seen: {{ formatDate(service.last_seen) }}</div>
          </div>
          <RouterLink 
            :to="`/services/${service.id}`" 
            class="mt-4 text-primary-600 hover:text-primary-700"
          >
            View Details →
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { format } from 'date-fns';
import { useServiceStore } from '@/stores/services';

const serviceStore = useServiceStore();

const formatDate = (date) => {
  if (!date) return 'Never';
  return format(new Date(date), 'MMM dd, HH:mm');
};

onMounted(() => {
  serviceStore.fetchServices();
});
</script>