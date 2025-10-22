<template>
  <div class="card">
    <div class="card-header flex justify-between">
      <h3 class="text-lg font-semibold">Recent Events</h3>
      <RouterLink to="/events" class="text-primary-600 text-sm">
        View all →
      </RouterLink>
    </div>
    <div class="card-body">
      <div class="space-y-2">
        <div v-for="event in events" :key="event.id" class="border-b pb-2">
          <div class="flex justify-between">
            <span :class="`level-${event.level} font-medium`">
              {{ event.title }}
            </span>
            <span class="text-xs text-gray-500">
              {{ formatTime(event.created_at) }}
            </span>
          </div>
          <div class="text-sm text-gray-600">
            {{ event.service_name }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { format } from 'date-fns';
import { useEventStore } from '@/stores/events';

const eventStore = useEventStore();
const events = computed(() => eventStore.recentEvents);

const formatTime = (date) => {
  return format(new Date(date), 'HH:mm:ss');
};
</script>