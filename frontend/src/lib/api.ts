import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  refreshToken: (refreshToken: string) => api.post('/auth/refresh-token', { refreshToken }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: any) => api.post('/auth/reset-password', data),
  verifyEmail: (token: string) => api.get(`/auth/verify-email/${token}`),
  getProfile: () => api.get('/auth/profile')
};

// Startup API
export const startupAPI = {
  create: (data: any) => api.post('/startups', data),
  getAll: (params?: any) => api.get('/startups', { params }),
  getById: (id: string) => api.get(`/startups/${id}`),
  update: (id: string, data: any) => api.put(`/startups/${id}`, data),
  delete: (id: string) => api.delete(`/startups/${id}`),
  generate: (id: string) => api.post(`/startups/${id}/generate`),
  getStatus: (id: string) => api.get(`/startups/${id}/status`),
  publish: (id: string, isPublic: boolean) => api.post(`/startups/${id}/publish`, { isPublic }),
  duplicate: (id: string) => api.post(`/startups/${id}/duplicate`),
  export: (id: string, format: string) => api.get(`/startups/${id}/export`, { params: { format } })
};

// Template API
export const templateAPI = {
  create: (data: any) => api.post('/templates', data),
  getAll: (params?: any) => api.get('/templates', { params }),
  getById: (id: string) => api.get(`/templates/${id}`),
  update: (id: string, data: any) => api.put(`/templates/${id}`, data),
  delete: (id: string) => api.delete(`/templates/${id}`),
  review: (id: string, data: any) => api.post(`/templates/${id}/review`, data),
  getMy: () => api.get('/templates/my/templates')
};

// Payment API
export const paymentAPI = {
  createCheckout: (data: any) => api.post('/payments/checkout', data),
  createPortal: () => api.post('/payments/portal'),
  getSubscription: () => api.get('/payments/subscription'),
  cancelSubscription: () => api.post('/payments/subscription/cancel'),
  purchaseTemplate: (templateId: string) => api.post(`/payments/purchase/template/${templateId}`),
  getPurchases: (params?: any) => api.get('/payments/purchases', { params })
};

// User API
export const userAPI = {
  updateProfile: (data: any) => api.put('/users/profile', data),
  updatePreferences: (data: any) => api.put('/users/preferences', data),
  getNotifications: (params?: any) => api.get('/users/notifications', { params }),
  markNotificationRead: (id: string) => api.put(`/users/notifications/${id}/read`),
  getActivity: (params?: any) => api.get('/users/activity', { params }),
  createApiKey: (data: any) => api.post('/users/api-keys', data),
  getApiKeys: () => api.get('/users/api-keys'),
  deleteApiKey: (id: string) => api.delete(`/users/api-keys/${id}`)
};

// Analytics API
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getStartup: (id: string) => api.get(`/analytics/startup/${id}`),
  trackEvent: (data: any) => api.post('/analytics/track', data)
};

// Marketplace API
export const marketplaceAPI = {
  getStartups: (params?: any) => api.get('/marketplace/startups', { params }),
  getFeatured: () => api.get('/marketplace/featured'),
  search: (q: string, params?: any) => api.get('/marketplace/search', { params: { q, ...params } })
};

// Admin API
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  updateUserRole: (id: string, role: string) => api.put(`/admin/users/${id}/role`, { role }),
  getStartups: (params?: any) => api.get('/admin/startups', { params }),
  featureStartup: (id: string, isFeatured: boolean) => api.put(`/admin/startups/${id}/feature`, { isFeatured }),
  approveTemplate: (id: string, isApproved: boolean) => api.put(`/admin/templates/${id}/approve`, { isApproved }),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data: any) => api.put('/admin/settings', data)
};

export default api;
