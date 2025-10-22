import { defineStore } from 'pinia';
import api from '@/services/api';

export const useAlertStore = defineStore('alerts', {
  state: () => ({
    alerts: [],
    loading: false,
    error: null,
    statistics: null
  }),

  getters: {
    activeAlerts: (state) => {
      return state.alerts.filter(a => a.is_active);
    },

    resolvedAlerts: (state) => {
      return state.alerts.filter(a => !a.is_active);
    },

    alertsBySeverity: (state) => {
      const grouped = {
        critical: [],
        error: [],
        warning: [],
        info: [],
        debug: []
      };
      
      state.activeAlerts.forEach(alert => {
        if (grouped[alert.severity]) {
          grouped[alert.severity].push(alert);
        }
      });
      
      return grouped;
    },

    criticalAlerts: (state) => {
      return state.activeAlerts.filter(a => a.severity === 'critical');
    },

    activeAlertCount: (state) => state.activeAlerts.length,
    
    criticalAlertCount: (state) => state.criticalAlerts.length
  },

  actions: {
    async fetchAlerts(params = {}) {
      this.loading = true;
      this.error = null;
      
      try {
        const response = await api.get('/alerts', { params });
        this.alerts = response.data;
      } catch (error) {
        console.error('Failed to fetch alerts:', error);
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },

    async fetchAlertById(id) {
      try {
        const response = await api.get(`/alerts/${id}`);
        return response.data;
      } catch (error) {
        console.error('Failed to fetch alert:', error);
        throw error;
      }
    },

    async createAlert(alertData) {
      try {
        const response = await api.post('/alerts', alertData);
        this.addAlert(response.data);
        return response.data;
      } catch (error) {
        console.error('Failed to create alert:', error);
        throw error;
      }
    },

    async resolveAlert(id, resolutionNotes = '') {
      try {
        const response = await api.patch(`/alerts/${id}/resolve`, {
          resolution_notes: resolutionNotes
        });
        this.updateAlert(response.data);
        return response.data;
      } catch (error) {
        console.error('Failed to resolve alert:', error);
        throw error;
      }
    },

    async deleteAlert(id) {
      try {
        await api.delete(`/alerts/${id}`);
        const index = this.alerts.findIndex(a => a.id === id);
        if (index !== -1) {
          this.alerts.splice(index, 1);
        }
      } catch (error) {
        console.error('Failed to delete alert:', error);
        throw error;
      }
    },

    async fetchStatistics() {
      try {
        const response = await api.get('/alerts/stats/summary');
        this.statistics = response.data;
        return response.data;
      } catch (error) {
        console.error('Failed to fetch alert statistics:', error);
        throw error;
      }
    },

    addAlert(alert) {
      // Add to beginning (newest first)
      this.alerts.unshift(alert);
    },

    updateAlert(alert) {
      const index = this.alerts.findIndex(a => a.id === alert.id);
      if (index !== -1) {
        this.alerts[index] = alert;
      } else {
        this.addAlert(alert);
      }
    },

    getAlertsByServiceId(serviceId) {
      return this.alerts.filter(a => a.service_id === serviceId);
    }
  }
});