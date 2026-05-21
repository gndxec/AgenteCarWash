import api from './client';

/* =========================
   AUTH
========================= */

export const login = ({ username, password }) =>
  api.post('/api/auth/token/', { username, password });

export const verifyToken = (token) =>
  api.post('/api/auth/token/verify/', { token });

/* =========================
   CONVERSACIONES
========================= */

export const getConversations = () =>
  api.get('/api/agent/conversations/');

export const getConversation = (id) =>
  api.get(`/api/agent/conversations/${id}/`);

export const createConversation = (data = {}) =>
  api.post('/api/agent/conversations/', data);

export const sendMessage = (id, content) =>
  api.post(
    `/api/agent/conversations/${id}/message/`,
    { content }
  );

export const sendManualReply = (id, content) =>
  api.post(
    `/api/agent/conversations/${id}/manual-reply/`,
    { content }
  );

export const uploadVoucher = (id, file) => {
  const form = new FormData();

  form.append('voucher', file);

  return api.post(
    `/api/agent/conversations/${id}/voucher/`,
    form,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
};

/* =========================
   SLOTS / ÓRDENES
========================= */

export const getSlots = () =>
  api.get('/api/schedule/slots/');

export const getAvailableSlots = ({ date, service_id }) =>
  api.post('/api/schedule/available-slots/', { date, service_id });

export const getOrders = () =>
  api.get('/api/orders/');

/* =========================
   CATÁLOGO
========================= */

export const getProducts = () =>
  api.get('/api/catalog/products/');

export const getZones = () =>
  api.get('/api/catalog/service-zones/');

/* =========================
   PRODUCTOS
========================= */

export const createProduct = (data) =>
  api.post('/api/catalog/products/', data);

export const updateProduct = (id, data) =>
  api.put(`/api/catalog/products/${id}/`, data);

export const patchProduct = (id, data) =>
  api.patch(`/api/catalog/products/${id}/`, data);

export const deleteProduct = (id) =>
  api.delete(`/api/catalog/products/${id}/`);

// src/api/agent.js

export const createZone = async (data) => {
  const response = await api.post('/api/catalog/service-zones/', data);
  return response.data;
};

export const updateZone = (id, data) =>
  api.patch(`/api/catalog/service-zones/${id}/`, data);

export const deleteZone = (id) =>
  api.delete(`/api/catalog/service-zones/${id}/`);

export const getSectors = (params = {}) =>
  api.get('/api/catalog/sectors/', { params });

export const createSector = (data) =>
  api.post('/api/catalog/sectors/', data);

export const updateSector = (id, data) =>
  api.patch(`/api/catalog/sectors/${id}/`, data);

export const deleteSector = (id) =>
  api.delete(`/api/catalog/sectors/${id}/`);

export const getActiveBehavior = () =>
  api.get('/api/agent/behaviors/active/');

export const updateActiveBehavior = (data) =>
  api.patch('/api/agent/behaviors/active/', data);

export const getSystemConfig = () =>
  api.get('/api/agent/system-config/current/');

export const updateSystemConfig = (data) =>
  api.patch('/api/agent/system-config/current/', data);
