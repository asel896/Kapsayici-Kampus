import axios from "axios";

// 🌐 BACKEND URL: Eğer render, heroku veya localde çalışıyorsan burayı güncelle
const API_BASE_URL = "http://localhost:5000/api"; 

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// 🔑 Her isteğe otomatik olarak LocalStorage'daki güncel Token'ı ekler
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 🚨 401 Unauthorized hatası gelirse otomatik olarak çıkış tetikler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("buddyocto_user");
      // App.jsx'teki auth-error event'ini tetikler
      window.dispatchEvent(new CustomEvent("auth-error", { detail: { status: 401 } }));
    }
    return Promise.reject(error);
  }
);

/* =====================================================
    ENDPOINT TANIMLAMALARI (API SERVISLERI)
===================================================== */
export const authService = {
  login: (credentials) => api.post("/auth/login", credentials),
  register: (userData) => api.post("/auth/register", userData),
  me: () => api.get("/auth/me"),
};

export const sessionService = {
  getAll: () => api.get("/sessions"),
  create: (sessionData) => api.post("/sessions", sessionData), // Yeni pomodoro bitince kaydetmek için
};

export const taskService = {
  getAll: () => api.get("/tasks"),
  create: (taskData) => api.post("/tasks", taskData),
  toggle: (id) => api.put(`/tasks/${id}/toggle`),
  delete: (id) => api.delete(`/tasks/${id}`),
};

export default api;