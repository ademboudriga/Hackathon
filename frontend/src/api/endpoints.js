import api from './client';

export const productsApi = {
  list: (params) => api.get('/products', { params }).then((r) => r.data),
  get: (id) => api.get(`/products/${id}`).then((r) => r.data),
  byCategory: (category) => api.get(`/products/category/${category}`).then((r) => r.data),
  byType: (type) => api.get(`/products/type/${type}`).then((r) => r.data),
  search: (q) => api.get('/products/search', { params: { q } }).then((r) => r.data),
  recommendations: (params) => api.get('/products/recommendations', { params }).then((r) => r.data),
  originals: () => api.get('/products/originals').then((r) => r.data),
  metaTypes: () => api.get('/products/meta/types').then((r) => r.data)
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  update: (payload) => api.put('/auth/me', payload).then((r) => r.data)
};

export const cartApi = {
  get: () => api.get('/cart').then((r) => r.data),
  add: (payload) => api.post('/cart', payload).then((r) => r.data),
  update: (id, quantity) => api.put(`/cart/${id}`, { quantity }).then((r) => r.data),
  remove: (id) => api.delete(`/cart/${id}`).then((r) => r.data),
  clear: () => api.delete('/cart').then((r) => r.data)
};

export const ordersApi = {
  create: () => api.post('/orders').then((r) => r.data),
  list: () => api.get('/orders').then((r) => r.data),
  get: (id) => api.get(`/orders/${id}`).then((r) => r.data)
};

export const surfApi = {
  start: (payload) => api.post('/surf/sessions/start', payload || {}).then((r) => r.data),
  pause: (id) => api.put(`/surf/sessions/${id}/pause`).then((r) => r.data),
  resume: (id) => api.put(`/surf/sessions/${id}/resume`).then((r) => r.data),
  finish: (id, duration, details) =>
    api.put(`/surf/sessions/${id}/finish`, { duration, ...(details || {}) }).then((r) => r.data),
  details: (id, payload) => api.put(`/surf/sessions/${id}/details`, payload).then((r) => r.data),
  list: () => api.get('/surf/sessions').then((r) => r.data),
  remove: (id) => api.delete(`/surf/sessions/${id}`).then((r) => r.data),
  statistics: () => api.get('/surf/statistics').then((r) => r.data),
  environment: (params) => api.get('/surf/environment', { params }).then((r) => r.data),
  forecast: (params) => api.get('/surf/forecast', { params }).then((r) => r.data)
};

export const aiApi = {
  status: () => api.get('/ai/status').then((r) => r.data),
  productDescription: (productId, level) =>
    api.post('/ai/product-description', { productId, level }).then((r) => r.data),
  recommendations: (criteria) => api.post('/ai/recommendations', criteria).then((r) => r.data),
  surfAssistant: (message, history, profile) =>
    api.post('/ai/surf-assistant', { message, history, ...(profile ? { profile } : {}) }).then((r) => r.data),
  reviewsSummary: (productId, level) =>
    api.post('/ai/reviews-summary', { productId, level }).then((r) => r.data),
  productQuestion: (productId, question, level) =>
    api.post('/ai/product-question', { productId, question, level }).then((r) => r.data)
};

export const favoritesApi = {
  list: () => api.get('/favorites').then((r) => r.data),
  add: (productId) => api.post('/favorites', { productId }).then((r) => r.data),
  remove: (productId) => api.delete(`/favorites/${productId}`).then((r) => r.data)
};
