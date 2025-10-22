<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold">Service Details</h1>
      <RouterLink to="/services" class="btn btn-secondary">
        ← Back to Services
      </RouterLink>
    </div>
    
    <div class="card" v-if="service">
      <div class="card-body">
        <h2 class="text-xl font-semibold">{{ service.display_name }}</h2>
        <p class="text-gray-600">{{ service.name }}</p>
        <div class="mt-4">
          <span :class="`status-badge status-${service.status}`">
            {{ service.status }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useServiceStore } from '@/stores/services';

const route = useRoute();
const serviceStore = useServiceStore();
const service = ref(null);

onMounted(async () => {
  const id = route.params.id;
  service.value = await serviceStore.fetchServiceById(id);
});
</script>