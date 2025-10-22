<template>
  <div class="card">
    <div class="card-header">
      <h3 class="text-lg font-semibold">Service Status</h3>
    </div>
    <div class="card-body space-y-2">
      <div v-for="service in services" :key="service.id" class="flex items-center justify-between">
        <span class="text-sm">{{ service.display_name }}</span>
        <span :class="`status-badge status-${service.status}`">
          {{ service.status }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useServiceStore } from '@/stores/services';

const serviceStore = useServiceStore();
const services = computed(() => serviceStore.services.slice(0, 5));
</script>