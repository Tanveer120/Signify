import api from './api';

export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

export const adminService = {
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  createUser: async (userData) => {
    const res = await api.post('/admin/create-user', userData);
    return res.data;
  },

  createDocType: async (docTypeData) => {
    const res = await api.post('/admin/document-types', docTypeData);
    return res.data;
  },

  updateDocType: async (id, docTypeData) => {
    const res = await api.put(`/admin/document-types/${id}`, docTypeData);
    return res.data;
  },

  deleteDocType: async (id) => {
    const res = await api.delete(`/admin/document-types/${id}`);
    return res.data;
  },
};

export const docTypeService = {
  getAll: async () => {
    const res = await api.get('/document-types');
    return res.data;
  },
};

export const fileService = {
  upload: async (formData) => {
    const res = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  checkStatus: async (filename, typeId) => {
    const res = await api.get('/status', { params: { filename, typeId } });
    return res.data;
  },

  download: async (filename, typeId) => {
    const res = await api.get('/download', {
      params: { filename, typeId },
      responseType: 'blob',
    });
    return res;
  },
};
