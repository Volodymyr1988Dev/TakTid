import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '../types/userInterface'
import * as authApi from '../api/auth.api'
import { refreshAuthSession } from '../api/refreshManager';
import axios from 'axios';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  //const accessToken = ref<string | null>(null)
  const isLoading = ref(false)
  const isInitialized = ref(false)
  let initAuthPromise: Promise<void> | null = null;
  const isAuthenticated = computed(() => !!user.value)

   function clearAuth() {
    user.value = null
  }
/*
  async function initAuth() {
    try {
      await authApi.refresh()
      const {data} = await authApi.me()
      user.value = data
    } catch {
      clearAuth()
    } finally {
      isInitialized.value = true
    }
  }  
*/
  //let initAuthPromise: Promise<void> | null = null
/*
async function initAuth(force = false): Promise<void> {
  if (initAuthPromise) {
    return initAuthPromise
  }

  if (isInitialized.value && !force) {
    return
  }

  initAuthPromise = (async () => {
    try {
      const { data } = await authApi.refresh()

      if (data?.user) {
        user.value = data.user
      } else {
        clearAuth()
      }
    } catch (error) {
      clearAuth()
      console.error('Auth initialization failed:', error)
    } finally {
      isInitialized.value = true
    }
  })()

  try {
    await initAuthPromise
  } finally {
    initAuthPromise = null
  }
}*/

const initAuth = (force = false): Promise<void> => {
  if (isInitialized.value && !force) {
    return Promise.resolve();
  }

  if (initAuthPromise) {
    return initAuthPromise;
  }

  initAuthPromise = (async () => {
    isLoading.value = true;

    try {
      const data = await refreshAuthSession();
      if (data?.user) {
        user.value = data.user;
      } else {
        clearAuth();
      }
    } catch (error) {
      console.error('Auth initialization failed:', error);

      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      // Тільки підтверджена відмова авторизації
      // означає, що користувач має увійти знову.
      if (status === 401 || status === 403) {
        clearAuth();
      }
    } finally {
      isInitialized.value = true;
      isLoading.value = false;
    }
  })().finally(() => {
    initAuthPromise = null;
  });

  return initAuthPromise;
};

  /*
  async function initAuth(force = false) {
    if (isInitialized.value && !force) {
        return;
      }
    try {
      const { data } = await authApi.refresh()

      user.value = data.user
    } catch {
      clearAuth()
    } finally {
      isInitialized.value = true
    }
  }*/

  async function fetchMe() {

    try {
      isLoading.value = true
      const { data } = await authApi.me()
      user.value = data
    } catch {
      clearAuth()
    } finally {
      isLoading.value = false
      isInitialized.value = true
    }
  }
  async function login(payload: { email: string, password: string }) {
    //await authApi.login(payload)
    //const { data } = await authApi.me()
    //user.value = data
    try {
        isLoading.value = true;

        const { data } =
          await authApi.login(payload);

        user.value = data.user;
        isInitialized.value = true;
      } finally {
        isLoading.value = false;
      }
  }

  function resetAuth() {
      clearAuth();

      isInitialized.value =
        false;
    }

  function setUser(newUser: User) {
    user.value = newUser
     isInitialized.value = true;
  }

  async function logout() {
    try {
      await authApi.logout()
    } finally {
      clearAuth()
      isInitialized.value = true;
    }
  }

  return {
    user,
    //accessToken,
    isLoading,
    isAuthenticated,
    isInitialized,
    fetchMe,
    initAuth,
    setUser,
    logout,
    login,
    clearAuth,
    resetAuth
  }
})