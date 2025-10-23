import axios from 'axios';
import type { ApiError, User } from '../types';

// Create axios instance with base configuration
export const api = axios.create({
  baseURL: '/api', // Use relative path to leverage Vite proxy
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // Transform error to consistent format
    const apiError: ApiError = {
      title: error.response?.data?.title || 'An error occurred',
      detail: error.response?.data?.detail || error.message || 'Unknown error',
      status: error.response?.status || 500,
      type: error.response?.data?.type || 'about:blank',
      instance: error.response?.data?.instance || window.location.pathname,
      code: error.response?.data?.code
    };
    
    return Promise.reject(apiError);
  }
);

// Utility function to handle async operations with loading states
export const withLoading = async <T>(
  operation: () => Promise<T>,
  setLoading?: (loading: boolean) => void
): Promise<T> => {
  try {
    setLoading?.(true);
    return await operation();
  } finally {
    setLoading?.(false);
  }
};

// Utility function to format dates for API
export const formatDateForApi = (date: Date): string => {
  return date.toISOString().split('T')[0]; // YYYY-MM-DD format
};

// Utility function to parse API dates
export const parseApiDate = (dateString: string): Date => {
  return new Date(dateString);
};

// Storage utilities
export const storage = {
  setToken: (token: string) => localStorage.setItem('authToken', token),
  getToken: () => localStorage.getItem('authToken'),
  removeToken: () => localStorage.removeItem('authToken'),
  setUser: (user: User) => localStorage.setItem('user', JSON.stringify(user)),
  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
  removeUser: () => localStorage.removeItem('user'),
  clear: () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  }
};