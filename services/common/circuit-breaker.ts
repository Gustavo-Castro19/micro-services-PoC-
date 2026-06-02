import CircuitBreaker from 'opossum';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

const defaultOptions: CircuitBreaker.Options = {
  timeout: 10000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000,
  rollingCountTimeout: 10000,
  rollingCountBuckets: 10,
  name: 'unnamed',
};

export interface ServiceBreaker {
  request: <T = unknown>(config: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
}

export function createServiceBreaker(name: string, client: AxiosInstance): ServiceBreaker {
  const breaker = new CircuitBreaker(
    async (config: AxiosRequestConfig) => {
      const response = await client.request(config);
      return response;
    },
    { ...defaultOptions, name },
  );

  breaker.on('open', () => console.log(`[CB] ${name} aberto`));
  breaker.on('halfOpen', () => console.log(`[CB] ${name} semi-aberto`));
  breaker.on('close', () => console.log(`[CB] ${name} fechado`));
  breaker.on('fallback', () => console.log(`[CB] ${name} fallback ativado`));
  breaker.on('reject', () => console.log(`[CB] ${name} rejeitou chamada`));

  return {
    request: async <T>(config: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
      return breaker.fire(config) as Promise<AxiosResponse<T>>;
    },
  };
}
