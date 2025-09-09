import api from './api';

export const salonService = {
  async register(userData) {
    const response = await api.post('/salon/register', userData);
    return response.data;
  },

  async updateDetails(id, details) {
    const response = await api.put(`/salon/details/${id}`, details);
    return response.data;
  },

  async setup(formData) {
    // Use axios directly to send multipart/form-data with auth header handled by interceptor
    const response = await api.post('/salon/setup', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async getDashboard(salonId) {
    const path = salonId ? `/salon/dashboard/${salonId}` : '/salon/dashboard';
    const response = await api.get(path);
    return response.data;
  },

  async getAppointments({ page = 1, limit = 5, status, date } = {}) {
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('limit', limit);
    if (status) params.set('status', status);
    if (date) params.set('date', date);
    const response = await api.get(`/salon/appointments?${params.toString()}`);
    return response.data;
  },
};