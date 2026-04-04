import axios from "axios";
import { env } from "@/utils/env";
import { log } from "@/utils/logger";

const api = axios.create({
  baseURL: env.API_URL,
  timeout: 5000,
});

api.interceptors.request.use((config) => {
  // inject token if needed
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    log("API Error", err);
    return Promise.reject({
      message: err.response?.data?.message || "Something went wrong",
    });
  }
);

export default api;