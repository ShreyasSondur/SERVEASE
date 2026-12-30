import axios from "axios";

// Base URL points to FastAPI backend
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
    "X-App-Secret": process.env.NEXT_PUBLIC_APP_SECRET || "SERVIZ_APP_PROD_SECRET_KEY_2026",
  },
});

// Interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    // We check if running in browser before accessing localStorage
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
