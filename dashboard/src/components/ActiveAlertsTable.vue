<template>
  <div class="overflow-x-auto">
    <table class="w-full">
      <thead>
        <tr class="border-b">
          <th class="text-left p-2">Severity</th>
          <th class="text-left p-2">Service</th>
          <th class="text-left p-2">Alert</th>
          <th class="text-left p-2">Time</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="alert in alerts" :key="alert.id" class="border-b">
          <td class="p-2">
            <span :class="`level-${alert.severity}`">{{ alert.severity }}</span>
          </td>
          <td class="p-2">{{ alert.service_name }}</td>
          <td class="p-2">{{ alert.title }}</td>
          <td class="p-2">{{ formatTime(alert.triggered_at) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { format } from 'date-fns';
import { useAlertStore } from '@/stores/alerts';

const props = defineProps({
  limit: {
    type: Number,
    default: 10
  }
});

const alertStore = useAlertStore();
const alerts = computed(() => alertStore.activeAlerts.slice(0, props.limit));

const formatTime = (date) => {
  return format(new Date(date), 'HH:mm');
};
</script>