import axios from 'axios';

export interface RefreshResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    isAdmin: boolean;
    CanCreateProjects: boolean;
    SpecialCan: boolean;
  };
}

const refreshClient = axios.create({
  //baseURL: '/api',
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let refreshPromise: Promise<RefreshResponse> | null = null;

export function refreshAuthSession(): Promise<RefreshResponse> {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post<RefreshResponse>('/auth/refresh')
      .then(({ data }) => data)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}