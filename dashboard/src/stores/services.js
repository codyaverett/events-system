import { defineStore } from 'pinia';
import api from '@/services/api';

export const useServiceStore = defineStore('services', {
  state: () => ({
    services: [],
    loading: false,
    error: null,
    healthOverview: null
  }),

  getters: {
    servicesByStatus: (state) => {
      const grouped = {
        healthy: [],
        degraded: [],
        down: [],
        unknown: []
      };
      
      state.services.forEach(service => {
        if (grouped[service.status]) {
          grouped[service.status].push(service);
        }
      });
      
      return grouped;
    },

    healthyServices: (state) => {
      return state.services.filter(s => s.status === 'healthy');
    },

    unhealthyServices: (state) => {
      return state.services.filter(s => s.status !== 'healthy' && s.status !== 'unknown');
    },

    serviceCount: (state) => state.services.length,

    healthPercentage: (state) => {
      if (state.services.length === 0) return 0;
      const healthy = state.services.filter(s => s.status === 'healthy').length;
      return Math.round((healthy / state.services.length) * 100);
    }
  },

  actions: {
    async fetchServices() {
      this.loading = true;
      this.error = null;
      
      try {
        const response = await api.get('/services');
        this.services = response.data;
      } catch (error) {
        console.error('Failed to fetch services:', error);
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },

    async fetchServiceById(id) {
      try {
        const response = await api.get(`/services/${id}`);
        return response.data;
      } catch (error) {
        console.error('Failed to fetch service:', error);
        throw error;
      }
    },

    async createService(serviceData) {
      try {
        const response = await api.post('/services', serviceData);
        this.services.push(response.data);
        return response.data;
      } catch (error) {
        console.error('Failed to create service:', error);
        throw error;
      }
    },

    async updateService(id, updates) {
      try {
        const response = await api.put(`/services/${id}`, updates);
        const index = this.services.findIndex(s => s.id === id);
        if (index !== -1) {
          this.services[index] = response.data;
        }
        return response.data;
      } catch (error) {
        console.error('Failed to update service:', error);
        throw error;
      }
    },

    async updateServiceStatus(service) {
      const index = this.services.findIndex(s => s.id === service.id);
      if (index !== -1) {
        this.services[index] = { ...this.services[index], ...service };
      }
    },

    async changeServiceStatus(id, status) {
      try {
        const response = await api.patch(`/services/${id}/status`, { status });
        const index = this.services.findIndex(s => s.id === id);
        if (index !== -1) {
          this.services[index] = response.data;
        }
        return response.data;
      } catch (error) {
        console.error('Failed to change service status:', error);
        throw error;
      }
    },

    async deleteService(id) {
      try {
        await api.delete(`/services/${id}`);
        const index = this.services.findIndex(s => s.id === id);
        if (index !== -1) {
          this.services.splice(index, 1);
        }
      } catch (error) {
        console.error('Failed to delete service:', error);
        throw error;
      }
    },

    async fetchHealthOverview() {
      try {
        const response = await api.get('/services/health/overview');
        this.healthOverview = response.data;
        return response.data;
      } catch (error) {
        console.error('Failed to fetch health overview:', error);
        throw error;
      }
    },

    getServiceByName(name) {
      return this.services.find(s => s.name === name);
    },

    getServiceById(id) {
      return this.services.find(s => s.id === id);
    }
  }
});