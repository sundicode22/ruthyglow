import axios, { type AxiosRequestConfig, isAxiosError } from "axios";

/** Every call from the browser to our own API goes through here. Only the `api` files of a feature import it. */
const client = axios.create({ baseURL: "/api" });

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

// Every failure becomes an ApiError with a message we can show.
client.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error) || !isAxiosError<{ message?: string }>(error)) return Promise.reject(error);
  const offline = "We could not reach the site. Check your connection and try again.";
  const message = error.response ? (error.response.data?.message ?? "Something went wrong. Please try again.") : offline;
  return Promise.reject(new ApiError(message, error.response?.status ?? 0));
});

/** What is left of a server value after it has travelled as JSON: dates arrive as text. */
export type Json<T> = T extends Date ? string : T extends object ? { [K in keyof T]: Json<T[K]> } : T;
/** The JSON answer of a server function. */
export type Answer<F extends (...args: never[]) => unknown> = Json<Awaited<ReturnType<F>>>;

type Config = AxiosRequestConfig;
export const http = {
  get: async <T>(url: string, config?: Config) => (await client.get<T>(url, config)).data,
  post: async <T>(url: string, body?: unknown, config?: Config) => (await client.post<T>(url, body, config)).data,
  put: async <T>(url: string, body: unknown, config?: Config) => (await client.put<T>(url, body, config)).data,
  patch: async <T>(url: string, body: unknown, config?: Config) => (await client.patch<T>(url, body, config)).data,
  delete: async <T>(url: string, config?: Config) => (await client.delete<T>(url, config)).data,
};
