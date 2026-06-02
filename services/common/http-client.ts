import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';

const TIMEOUT = 5000;
const MAX_RETRIES = 3;

export function createHttpClient(baseURL?: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: TIMEOUT,
    headers: { Accept: 'application/json' },
  });

  client.interceptors.request.use(
    (config) => {
      console.log(`[HTTP] ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`);
      return config;
    },
    (error) => Promise.reject(error),
  );

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config as AxiosRequestConfig & { _retryCount?: number };
      if (!config || config._retryCount === undefined) {
        config._retryCount = 0;
      }

      if (config._retryCount < MAX_RETRIES && (!error.response || error.response.status >= 500)) {
        config._retryCount += 1;
        const delay = Math.min(200 * Math.pow(2, config._retryCount - 1), 2000);
        console.log(`[HTTP] Retry ${config._retryCount}/${MAX_RETRIES} after ${delay}ms`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return client(config);
      }

      return Promise.reject(error);
    },
  );

  return client;
}
