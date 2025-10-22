import { defineStore } from 'pinia';
import api from '@/services/api';

export const useEventStore = defineStore('events', {
  state: () => ({
    events: [],
    loading: false,
    error: null,
    filters: {
      service: '',
      level: '',
      tag: '',
      from: null,
      to: null
    },
    pagination: {
      total: 0,
      limit: 100,
      offset: 0,
      pages: 0
    },
    statistics: null
  }),

  getters: {
    filteredEvents: (state) => {
      let filtered = [...state.events];
      
      if (state.filters.service) {
        filtered = filtered.filter(e => e.service_name === state.filters.service);
      }
      
      if (state.filters.level) {
        filtered = filtered.filter(e => e.level === state.filters.level);
      }
      
      if (state.filters.tag) {
        filtered = filtered.filter(e => e.tags && e.tags.includes(state.filters.tag));
      }
      
      return filtered;
    },

    eventsByLevel: (state) => {
      const counts = {
        debug: 0,
        info: 0,
        warning: 0,
        error: 0,
        critical: 0
      };
      
      state.events.forEach(event => {
        if (counts.hasOwnProperty(event.level)) {
          counts[event.level]++;
        }
      });
      
      return counts;
    },

    recentEvents: (state) => {
      return state.events.slice(0, 10);
    },

    criticalEvents: (state) => {
      return state.events.filter(e => e.level === 'critical' || e.level === 'error');
    }
  },

  actions: {
    async fetchEvents(params = {}) {
      this.loading = true;
      this.error = null;
      
      try {
        const queryParams = {
          ...this.filters,
          ...params,
          limit: params.limit || this.pagination.limit,
          offset: params.offset || this.pagination.offset
        };

        const response = await api.get('/events', { params: queryParams });
        
        this.events = response.data.data;
        this.pagination = response.data.pagination;
      } catch (error) {
        console.error('Failed to fetch events:', error);
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },

    async fetchEventById(id) {
      try {
        const response = await api.get(`/events/${id}`);
        return response.data;
      } catch (error) {
        console.error('Failed to fetch event:', error);
        throw error;
      }
    },

    async createEvent(eventData) {
      try {
        const response = await api.post('/events', eventData);
        this.addEvent(response.data);
        return response.data;
      } catch (error) {
        console.error('Failed to create event:', error);
        throw error;
      }
    },

    async updateEventTags(id, tags) {
      try {
        const response = await api.patch(`/events/${id}/tags`, { tags });
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
          this.events[index] = response.data;
        }
        return response.data;
      } catch (error) {
        console.error('Failed to update event tags:', error);
        throw error;
      }
    },

    async deleteEvent(id) {
      try {
        await api.delete(`/events/${id}`);
        this.removeEvent(id);
      } catch (error) {
        console.error('Failed to delete event:', error);
        throw error;
      }
    },

    async fetchStatistics(period = '24h') {
      try {
        const response = await api.get('/events/stats/summary', { 
          params: { period } 
        });
        this.statistics = response.data;
        return response.data;
      } catch (error) {
        console.error('Failed to fetch statistics:', error);
        throw error;
      }
    },

    addEvent(event) {
      // Add to beginning of array (newest first)
      this.events.unshift(event);
      
      // Keep only last 500 events in memory
      if (this.events.length > 500) {
        this.events = this.events.slice(0, 500);
      }
      
      // Update pagination total
      this.pagination.total++;
    },

    removeEvent(id) {
      const index = this.events.findIndex(e => e.id === id);
      if (index !== -1) {
        this.events.splice(index, 1);
        this.pagination.total--;
      }
    },

    setFilter(key, value) {
      this.filters[key] = value;
      this.fetchEvents();
    },

    clearFilters() {
      this.filters = {
        service: '',
        level: '',
        tag: '',
        from: null,
        to: null
      };
      this.fetchEvents();
    },

    setPage(page) {
      this.pagination.offset = (page - 1) * this.pagination.limit;
      this.fetchEvents();
    }
  }
});