<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold text-dark-900 dark:text-white">Dashboard</h1>
      <div class="text-sm text-dark-600 dark:text-dark-400">
        Last updated: {{ lastUpdated }}
      </div>
    </div>

    <!-- Stats Overview -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Total Services"
        :value="serviceStore.serviceCount"
        :change="serviceStore.healthPercentage"
        changeLabel="healthy"
        icon="ServerIcon"
        color="primary"
      />
      <StatCard
        title="Active Alerts"
        :value="alertStore.activeAlertCount"
        :change="alertStore.criticalAlertCount"
        changeLabel="critical"
        icon="ExclamationTriangleIcon"
        color="warning"
      />
      <StatCard
        title="Events (24h)"
        :value="eventStats.total_events || 0"
        :change="eventStats.error_count || 0"
        changeLabel="errors"
        icon="ChartBarIcon"
        color="info"
      />
      <StatCard
        title="System Health"
        :value="`${serviceStore.healthPercentage}%`"
        :change="serviceStore.unhealthyServices.length"
        changeLabel="issues"
        icon="HeartIcon"
        :color="serviceStore.healthPercentage > 80 ? 'success' : 'danger'"
      />
    </div>

    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Service Status -->
      <div class="lg:col-span-1">
        <ServiceStatusWidget />
      </div>

      <!-- Recent Events -->
      <div class="lg:col-span-2">
        <RecentEventsWidget />
      </div>
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Event Timeline Chart -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Event Timeline</h3>
        </div>
        <div class="card-body">
          <EventTimelineChart />
        </div>
      </div>

      <!-- Alert Distribution -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Alert Distribution</h3>
        </div>
        <div class="card-body">
          <AlertDistributionChart />
        </div>
      </div>
    </div>

    <!-- Active Alerts -->
    <div class="card">
      <div class="card-header flex justify-between items-center">
        <h3 class="text-lg font-semibold">Active Alerts</h3>
        <RouterLink to="/alerts" class="text-primary-600 hover:text-primary-700 text-sm">
          View all →
        </RouterLink>
      </div>
      <div class="card-body">
        <ActiveAlertsTable :limit="5" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { RouterLink } from 'vue-router';
import { format } from 'date-fns';
import { useEventStore } from '@/stores/events';
import { useServiceStore } from '@/stores/services';
import { useAlertStore } from '@/stores/alerts';
import StatCard from '@/components/StatCard.vue';
import ServiceStatusWidget from '@/components/ServiceStatusWidget.vue';
import RecentEventsWidget from '@/components/RecentEventsWidget.vue';
import EventTimelineChart from '@/components/EventTimelineChart.vue';
import AlertDistributionChart from '@/components/AlertDistributionChart.vue';
import ActiveAlertsTable from '@/components/ActiveAlertsTable.vue';

const eventStore = useEventStore();
const serviceStore = useServiceStore();
const alertStore = useAlertStore();

const lastUpdated = ref(format(new Date(), 'HH:mm:ss'));
const eventStats = ref({});
let refreshInterval;

const loadData = async () => {
  await Promise.all([
    serviceStore.fetchServices(),
    serviceStore.fetchHealthOverview(),
    alertStore.fetchAlerts({ is_active: true }),
    alertStore.fetchStatistics(),
    eventStore.fetchEvents({ limit: 20 }),
    eventStore.fetchStatistics('24h').then(stats => {
      eventStats.value = stats;
    })
  ]);
  
  lastUpdated.value = format(new Date(), 'HH:mm:ss');
};

onMounted(() => {
  loadData();
  
  // Refresh data every 30 seconds
  refreshInterval = setInterval(() => {
    loadData();
  }, 30000);
});

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
});
</script>