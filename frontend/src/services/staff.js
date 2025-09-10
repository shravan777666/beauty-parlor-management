import api from './api';

export const staffService = {
  async register(userData) {
    const response = await api.post('/staff/register', userData);
    return response.data;
  },

  async updateDetails(id, details) {
    const response = await api.put(`/staff/details/${id}`, details);
    return response.data;
  },

  async setup(payload) {
    // payload should include: contactNumber, skills (array), experience, availability, specialization, dateOfBirth, gender
    const response = await api.post('/staff/setup', payload);
    return response.data;
  },

  async getDashboard() {
    const response = await api.get('/staff/dashboard');
    return response.data;
  },
};