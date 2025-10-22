import { defineStore } from 'pinia';
import { io } from 'socket.io-client';
import { useToast } from 'vue-toastification';
import { useEventStore } from './events';
import { useServiceStore } from './services';
import { useAlertStore } from './alerts';

const toast = useToast();

export const useWebSocketStore = defineStore('websocket', {
  state: () => ({
    socket: null,
    connected: false,
    reconnectAttempts: 0,
    maxReconnectAttempts: 5
  }),

  actions: {
    connect() {
      const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';
      
      this.socket = io(wsUrl, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000
      });

      this.socket.on('connect', () => {
        this.connected = true;
        this.reconnectAttempts = 0;
        console.log('WebSocket connected');
        toast.success('Connected to live updates');

        // Subscribe to all events room
        this.socket.emit('subscribe', 'all_events');
      });

      this.socket.on('disconnect', () => {
        this.connected = false;
        console.log('WebSocket disconnected');
        toast.warning('Disconnected from live updates');
      });

      this.socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        this.reconnectAttempts++;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          toast.error('Failed to connect to live updates');
        }
      });

      // Listen for events
      this.setupEventListeners();
    },

    setupEventListeners() {
      const eventStore = useEventStore();
      const serviceStore = useServiceStore();
      const alertStore = useAlertStore();

      // New event
      this.socket.on('new_event', (event) => {
        eventStore.addEvent(event);
        
        // Show toast for error/critical events
        if (event.level === 'error' || event.level === 'critical') {
          toast.error(`${event.service_name}: ${event.title}`);
        }
      });

      // Service status changed
      this.socket.on('service_status_changed', (data) => {
        serviceStore.updateServiceStatus(data.service);
        
        const statusEmoji = {
          healthy: '✅',
          degraded: '⚠️',
          down: '❌',
          unknown: '❓'
        };
        
        toast.info(
          `${data.service.display_name} is now ${statusEmoji[data.newStatus]} ${data.newStatus}`
        );
      });

      // Alert created
      this.socket.on('alert_created', (alert) => {
        alertStore.addAlert(alert);
        
        if (alert.severity === 'critical') {
          toast.error(`Critical Alert: ${alert.title}`);
        } else if (alert.severity === 'error') {
          toast.warning(`Alert: ${alert.title}`);
        }
      });

      // Alert resolved
      this.socket.on('alert_resolved', (alert) => {
        alertStore.updateAlert(alert);
        toast.success(`Alert resolved: ${alert.title}`);
      });

      // Metrics updated
      this.socket.on('metrics_updated', (metrics) => {
        // Handle metrics updates
        console.log('Metrics updated:', metrics);
      });
    },

    subscribeToService(serviceName) {
      if (this.socket && this.connected) {
        this.socket.emit('subscribe', `service:${serviceName}`);
      }
    },

    unsubscribeFromService(serviceName) {
      if (this.socket && this.connected) {
        this.socket.emit('unsubscribe', `service:${serviceName}`);
      }
    },

    disconnect() {
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
        this.connected = false;
      }
    }
  }
});