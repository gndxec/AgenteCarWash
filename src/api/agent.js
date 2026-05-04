import api from './client';

export const getConversations = () => api.get('/api/agent/conversations/');

export const getConversation = (id) => api.get(`/api/agent/conversations/${id}/`);

export const createConversation = (data = {}) =>
  api.post('/api/agent/conversations/', data);

export const sendMessage = (id, content) =>
  api.post(`/api/agent/conversations/${id}/message/`, { content });

export const uploadVoucher = (id, file) => {
  const form = new FormData();
  form.append('voucher', file);
  return api.post(`/api/agent/conversations/${id}/voucher/`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getSlots = () => api.get('/api/schedule/slots/');

export const getOrders = () => api.get('/api/orders/');

export const getProducts = () => api.get('/api/catalog/products/');

export const getZones = () => api.get('/api/catalog/service-zones/');
