import axios from "axios";
import { useAuthStore } from "../store/AuthStore.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
});

let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !originalRequest.url?.includes("/auth/refresh-accessToken")) {
            originalRequest._retry = true;

            try {
                refreshPromise ??= axios.post(`${API_BASE_URL}/auth/refresh-accessToken`, {}, {
                    withCredentials: true
                });

                await refreshPromise;
                return api(originalRequest);
            } catch (refreshError) {
                useAuthStore.getState().forceLogout();
                return Promise.reject(refreshError);
            } finally {
                refreshPromise = null;
            }
        }

        return Promise.reject(error);
    }
);

export default api;
