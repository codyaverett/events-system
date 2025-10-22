<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold">Alerts</h1>
      <div class="flex items-center space-x-2">
        <button @click="showActive = !showActive" class="btn btn-secondary">
          {{ showActive ? 'Show All' : 'Show Active Only' }}
        </button>
        <button @click="refreshAlerts" class="btn btn-primary">
          Refresh
        </button>
      </div>
    </div>

    <!-- Alert Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold">{{ alertStore.activeAlertCount }}</div>
          <div class="text-sm text-gray-600">Active Alerts</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-red-600">
            {{ alertStore.criticalAlertCount }}
          </div>
          <div class="text-sm text-gray-600">Critical</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-yellow-600">
            {{ alertStore.alertsBySeverity.warning?.length || 0 }}
          </div>
          <div class="text-sm text-gray-600">Warnings</div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="text-2xl font-bold text-green-600">
            {{ alertStore.resolvedAlerts.length }}
          </div>
          <div class="text-sm text-gray-600">Resolved</div>
        </div>
      </div>
    </div>

    <!-- Alerts List -->
    <div class="card">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-b">
              <th class="text-left p-3">Status</th>
              <th class="text-left p-3">Severity</th>
              <th class="text-left p-3">Service</th>
              <th class="text-left p-3">Title</th>
              <th class="text-left p-3">Triggered</th>
              <th class="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="alert in filteredAlerts" 
              :key="alert.id" 
              class="border-b hover:bg-gray-50"
            >
              <td class="p-3">
                <span v-if="alert.is_active" class="badge bg-red-100 text-red-800">
                  Active
                </span>
                <span v-else class="badge bg-green-100 text-green-800">
                  Resolved
                </span>
              </td>
              <td class="p-3">
                <span :class="`level-${alert.severity}`">{{ alert.severity }}</span>
              </td>
              <td class="p-3">{{ alert.service_name }}</td>
              <td class="p-3">{{ alert.title }}</td>
              <td class="p-3">{{ formatDate(alert.triggered_at) }}</td>
              <td class="p-3">
                <button 
                  v-if="alert.is_active"
                  @click="resolveAlert(alert.id)"
                  class="text-green-600 hover:text-green-700"
                >
                  Resolve
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { format } from 'date-fns';
import { useAlertStore } from '@/stores/alerts';

const alertStore = useAlertStore();
const showActive = ref(true);

const filteredAlerts = computed(() => {
  if (showActive.value) {
    return alertStore.activeAlerts;
  }
  return alertStore.alerts;
});

const formatDate = (date) => {
  return format(new Date(date), 'MMM dd, HH:mm');
};

const refreshAlerts = () => {
  alertStore.fetchAlerts();
};

const resolveAlert = async (id) => {
  await alertStore.resolveAlert(id);
};

onMounted(() => {
  alertStore.fetchAlerts();
});
</script>