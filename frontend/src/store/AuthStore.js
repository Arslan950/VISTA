import { create } from "zustand";
import { handleApiError } from "../lib/errorHandler.js";
import api from "../lib/axiosInstance.js";
import { toast } from "react-toastify";

export const useAuthStore = create((set, get) => ({
    user: null,
    isLoggedIn: false,
    isLoading: true,

    checkAuth: async () => {
        try {
            const response = await api.get('/auth/userInfo');
            set({ user: response.data.data, isLoggedIn: true, isLoading: false });
        } catch {
            set({ user: null, isLoggedIn: false, isLoading: false });
        }
    },


    loggedOut: async () => {
        try {
            await api.post('/auth/logout');
        } catch (error) {
            handleApiError(error);
        } finally {
            set({ user: null, isLoggedIn: false, isLoading: false });
        }
    },

    forceLogout: () => {
        const wasLoggedIn = get().isLoggedIn;

        set({ user: null, isLoggedIn: false, isLoading: false });

        if (wasLoggedIn) {
            toast.info("Please log in again.");
        }
    },

    editUserInfo: async (preview, selectedGenres, fullName) => {
        const formData = {};
        if (preview) formData.avatar = preview;
        if (selectedGenres) formData.genres = selectedGenres;
        if (fullName) formData.fullName = fullName;

        try {
            const response = await api.patch('/auth/editInfo', formData);
            const userData = response?.data?.data;
            set({ user: userData });
            return true;

        } catch (error) {
            handleApiError(error);
            return false;
        }
    },

    googleAuth: async (code) => {
        try {
            const response = await api.post("/auth/google", {
                "code": code
            });

            const userData = response?.data?.data
            set({ user: userData, isLoggedIn: true, isLoading: false });
            const newUser = response?.data?.data?.newUser;

            return {
                isSuccess: true,
                newUser: newUser
            };

        } catch (error) {
            handleApiError(error);

            return {
                isSuccess: false,
            };
        }
    },

    deleteUser: async () => {
        try {
            await api.delete('/auth/delete-account');
            set({ user: null, isLoggedIn: false, isLoading: false });
            return true;
        } catch (error) {
            handleApiError(error);
            return false ;
        }
    }
}));
