import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const BACKEND_ORIGIN = API_BASE.startsWith('http')
  ? API_BASE.replace(/\/api\/?$/, '')
  : '';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civicai_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('civicai_token');
      localStorage.removeItem('civicai_user');
    }
    return Promise.reject(error);
  }
);

export function getImageUrl(urlPath) {
  if (!urlPath) return '';
  if (urlPath.startsWith('http')) return urlPath;
  return `${BACKEND_ORIGIN}${urlPath}`;
}

export default api;
