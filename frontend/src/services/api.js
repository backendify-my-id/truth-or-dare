import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach bearer token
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

// Auth endpoints
export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const verifyOTP = async (email, otp) => {
  const response = await api.post('/auth/verify-otp', { email, otp });
  return response.data;
};

export const register = async (name, email, password) => {
  const response = await api.post('/auth/register', { name, email, password });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/api/protected/me');
  return response.data;
};

// Room endpoint
export const createRoom = async () => {
  const response = await api.post('/api/rooms');
  return response.data.roomCode;
};

// Profile endpoints
export const updateProfile = async (profileData) => {
  const response = await api.put('/api/protected/profile', profileData);
  return response.data;
};

export const getProfileStatistics = async () => {
  const response = await api.get('/api/protected/profile/statistics');
  return response.data;
};

export const getTargetProfileStatistics = async (userId) => {
  const response = await api.get(`/api/protected/profile/${userId}/statistics`);
  return response.data;
};

export const unlockAchievement = async (achievementId) => {
  const response = await api.post('/api/protected/profile/achievements/unlock', { achievement_id: achievementId });
  return response.data;
};

export const changePassword = async (currentPassword, newPassword) => {
  const response = await api.post('/api/protected/profile/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return response.data;
};

export default api;
