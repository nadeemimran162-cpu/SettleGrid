import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function clearSessionStorage() {
  try {
    localStorage.removeItem("sg_token");
    localStorage.removeItem("sg_user");
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  const token = readStorage("sg_token");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);

    if (status === 401 && hadAuthHeader) {
      clearSessionStorage();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sg:unauthorized"));
      }
    }

    return Promise.reject(error);
  }
);

export default client;