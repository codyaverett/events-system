import axios from 'axios';
import { displayError } from './display.js';

class ApiClient {
  constructor(baseURL) {
    this.client = axios.create({
      baseURL: baseURL || process.env.API_URL || 'http://localhost:5000/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      response => response,
      error => {
        if (error.response) {
          const { status, data } = error.response;
          displayError(`API Error (${status}): ${data.message || data.error || 'Unknown error'}`);
        } else if (error.request) {
          displayError('No response from server. Please check if the API is running.');
        } else {
          displayError(`Request error: ${error.message}`);
        }
        throw error;
      }
    );
  }

  // Events
  async getEvents(params) {
    const response = await this.client.get('/events', { params });
    return response.data;
  }

  async getEvent(id) {
    const response = await this.client.get(`/events/${id}`);
    return response.data;
  }

  async createEvent(data) {
    const response = await this.client.post('/events', data);
    return response.data;
  }

  async updateEventTags(id, tags) {
    const response = await this.client.patch(`/events/${id}/tags`, { tags });
    return response.data;
  }

  async deleteEvent(id) {
    const response = await this.client.delete(`/events/${id}`);
    return response.data;
  }

  async getEventStats(period) {
    const response = await this.client.get('/events/stats/summary', { params: { period } });
    return response.data;
  }

  // Services
  async getServices() {
    const response = await this.client.get('/services');
    return response.data;
  }

  async getService(identifier) {
    const response = await this.client.get(`/services/${identifier}`);
    return response.data;
  }

  async createService(data) {
    const response = await this.client.post('/services', data);
    return response.data;
  }

  async updateService(id, data) {
    const response = await this.client.put(`/services/${id}`, data);
    return response.data;
  }

  async updateServiceStatus(id, status) {
    const response = await this.client.patch(`/services/${id}/status`, { status });
    return response.data;
  }

  async deleteService(id) {
    const response = await this.client.delete(`/services/${id}`);
    return response.data;
  }

  async getServiceHealth() {
    const response = await this.client.get('/services/health/overview');
    return response.data;
  }

  // Alerts
  async getAlerts(params) {
    const response = await this.client.get('/alerts', { params });
    return response.data;
  }

  async getAlert(id) {
    const response = await this.client.get(`/alerts/${id}`);
    return response.data;
  }

  async createAlert(data) {
    const response = await this.client.post('/alerts', data);
    return response.data;
  }

  async resolveAlert(id, resolutionNotes) {
    const response = await this.client.patch(`/alerts/${id}/resolve`, { 
      resolution_notes: resolutionNotes 
    });
    return response.data;
  }

  async deleteAlert(id) {
    const response = await this.client.delete(`/alerts/${id}`);
    return response.data;
  }

  async getAlertStats() {
    const response = await this.client.get('/alerts/stats/summary');
    return response.data;
  }

  // Metrics
  async getMetrics(serviceId, params) {
    const response = await this.client.get(`/metrics/service/${serviceId}`, { params });
    return response.data;
  }

  async recordMetrics(serviceId, data) {
    const response = await this.client.post(`/metrics/service/${serviceId}`, data);
    return response.data;
  }

  async getLatestMetrics() {
    const response = await this.client.get('/metrics/latest');
    return response.data;
  }

  async getAggregateMetrics(params) {
    const response = await this.client.get('/metrics/aggregate', { params });
    return response.data;
  }
}

// Create singleton instance
let apiInstance;

export const getApiClient = (baseURL) => {
  if (!apiInstance) {
    apiInstance = new ApiClient(baseURL);
  }
  return apiInstance;
};

export default getApiClient;