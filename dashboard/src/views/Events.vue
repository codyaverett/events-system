<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold">Events</h1>
      <button @click="refreshEvents" class="btn btn-primary">
        Refresh
      </button>
    </div>

    <!-- Filters -->
    <div class="card">
      <div class="card-body">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select v-model="filters.level" class="input" @change="applyFilters">
            <option value="">All Levels</option>
            <option value="debug">Debug</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
            <option value="critical">Critical</option>
          </select>
          <input 
            v-model="filters.service" 
            @change="applyFilters"
            placeholder="Filter by service..." 
            class="input" 
          />
          <input 
            v-model="filters.tag" 
            @change="applyFilters"
            placeholder="Filter by tag..." 
            class="input" 
          />
          <button @click="clearFilters" class="btn btn-secondary">
            Clear Filters
          </button>
        </div>
      </div>
    </div>

    <!-- Events Table -->
    <div class="card">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-b">
              <th class="text-left p-3">Time</th>
              <th class="text-left p-3">Service</th>
              <th class="text-left p-3">Level</th>
              <th class="text-left p-3">Title</th>
              <th class="text-left p-3">Tags</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="event in eventStore.events" :key="event.id" class="border-b hover:bg-gray-50">
              <td class="p-3">{{ formatDate(event.created_at) }}</td>
              <td class="p-3">{{ event.service_name }}</td>
              <td class="p-3">
                <span :class="`level-${event.level}`">{{ event.level }}</span>
              </td>
              <td class="p-3">{{ event.title }}</td>
              <td class="p-3">
                <span v-for="tag in event.tags" :key="tag" class="badge mr-1">
                  {{ tag }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { format } from 'date-fns';
import { useEventStore } from '@/stores/events';

const eventStore = useEventStore();
const filters = ref({
  level: '',
  service: '',
  tag: ''
});

const formatDate = (date) => {
  return format(new Date(date), 'MMM dd, HH:mm:ss');
};

const refreshEvents = () => {
  eventStore.fetchEvents();
};

const applyFilters = () => {
  Object.keys(filters.value).forEach(key => {
    eventStore.setFilter(key, filters.value[key]);
  });
};

const clearFilters = () => {
  filters.value = { level: '', service: '', tag: '' };
  eventStore.clearFilters();
};

onMounted(() => {
  eventStore.fetchEvents();
});
</script>