import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

/** Every test file imports this first. It points the code at a separate database, never the real one. */
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://ruthyglow:ruthyglow@127.0.0.1:5434/ruthyglow_test";
process.env.BETTER_AUTH_SECRET = "test-secret-for-local-tests-only-0123456789";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.CLOUDINARY_URL = "";
process.env.FAPSHI_API_USER = "test";
process.env.FAPSHI_API_KEY = "test";
process.env.FAPSHI_WEBHOOK_SECRET = "hook-secret";
Object.assign(process.env, { NODE_ENV: "test", RESEND_API_KEY: "", MAIL_FROM: "" });

/** Sends axios calls through globalThis.fetch, which the payment tests replace with a stand-in. Nothing leaves this computer. */
axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
  const res = await globalThis.fetch(axios.getUri(config), { method: config.method, body: config.data });
  const response = { data: await res.json(), status: res.status, statusText: res.statusText, headers: {}, config };
  if (!res.ok) throw new AxiosError("Request failed", AxiosError.ERR_BAD_RESPONSE, config, null, response);
  return response;
};
