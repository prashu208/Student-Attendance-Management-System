import api from './api';

export const studentService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/students', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/students/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/students', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/students/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/students/${id}`);
    return data;
  },
};
