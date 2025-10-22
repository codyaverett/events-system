<template>
  <div id="app" class="min-h-screen bg-gray-50 dark:bg-dark-900">
    <Navbar />
    <main class="container mx-auto px-4 py-8">
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { RouterView } from 'vue-router';
import Navbar from '@/components/Navbar.vue';
import { useWebSocketStore } from '@/stores/websocket';
import { useEventStore } from '@/stores/events';

const wsStore = useWebSocketStore();
const eventStore = useEventStore();

onMounted(() => {
  // Connect to WebSocket
  wsStore.connect();
  
  // Load initial data
  eventStore.fetchEvents();
});
</script>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>