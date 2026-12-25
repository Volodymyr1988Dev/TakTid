import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/auth.store';
//import { refresh } from './auth.api';
import { refreshAuthSession } from './refreshManager';

type RetryableRequestConfig = InternalAxiosRequestConfig & {
    _retry?: boolean;
  };

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  //baseURL: '/api',
  withCredentials: true,
});

/*
let refreshPromise: Promise<void> | null = null

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refresh()
      .then(({ data }) => {
        const authStore = useAuthStore();

        if (data?.user) {
          authStore.setUser(data.user);
        }
      })
      .catch(error => {

        const authStore = useAuthStore();

        authStore.clearAuth();

        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    //const authStore = useAuthStore()

    const originalRequest = error.config as
      RetryableRequestConfig
      | undefined

    if (!originalRequest) {return Promise.reject(error)}
    const requestUrl = originalRequest.url ?? ''

    if (requestUrl.includes('/auth/')) {
      return Promise.reject(error)
    }

    const status = error.response?.status

    if (status !== 401) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      useAuthStore().clearAuth()
      return Promise.reject(error)
    }
    originalRequest._retry = true

    try {
      await refreshAccessToken()

      return api(originalRequest)
    } catch (refreshError) {
      useAuthStore().clearAuth()

      return Promise.reject(refreshError)
    }
  },
)*/

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest =
      error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest
    ) {
      return Promise.reject(error);
    }

    const url = originalRequest.url ?? '';

    // Не запускаємо refresh для самих auth-операцій.
    const excludedAuthUrls = [
      '/auth/refresh',
      '/auth/login',
      '/auth/logout',
      '/auth/register',
    ];

    if (excludedAuthUrls.some((path) => url.includes(path))) {
      return Promise.reject(error);
    }

    // Не допускаємо нескінченного повторення запиту.
    if (originalRequest._retry) {
      useAuthStore().clearAuth();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const refreshed = await refreshAuthSession();

      const authStore = useAuthStore();
      authStore.setUser(refreshed.user);

      // Cookies браузер оновить із Set-Cookie відповіді сервера.
      return api(originalRequest);
    } catch (refreshError) {
      // Не очищаємо стан користувача через тимчасову помилку сервера.
      const status = axios.isAxiosError(refreshError)
        ? refreshError.response?.status
        : undefined;

      if (status === 401 || status === 403) {
        useAuthStore().clearAuth();
      }

      return Promise.reject(refreshError);
    }
  },
);

export default api;