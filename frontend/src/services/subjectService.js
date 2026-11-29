import api from './api';

export const subjectService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/subjects', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/subjects/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/subjects', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/subjects/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/subjects/${id}`);
    return data;
  },
};
