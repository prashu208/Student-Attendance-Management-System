import api from './api';

export const attendanceService = {
  mark: async (payload) => {
    const { data } = await api.post('/attendance', payload);
    return data;
  },
  getRecords: async (params = {}) => {
    const { data } = await api.get('/attendance', { params });
    return data;
  },
  getByStudent: async (studentId) => {
    const { data } = await api.get(`/attendance/student/${studentId}`);
    return data;
  },
  getBySubject: async (subjectId) => {
    const { data } = await api.get(`/attendance/subject/${subjectId}`);
    return data;
  },
  getSummary: async (params = {}) => {
    const { data } = await api.get('/attendance/summary', { params });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/attendance/${id}`);
    return data;
  },
};
