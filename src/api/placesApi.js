import axios from "axios";

export const apiClient = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      const refresh = localStorage.getItem("refresh");
      if (refresh) {
        originalRequest._retry = true;
        try {
          const res = await axios.post(
            `${apiClient.defaults.baseURL}/token/refresh/`,
            { refresh }
          );
          if (res.data?.access) {
            localStorage.setItem("access", res.data.access);
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${res.data.access}`;
            return apiClient(originalRequest);
          }
        } catch (refreshErr) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
        }
      }
    }
    return Promise.reject(error);
  }
);

export const fetchNearbyPlaces = async ({ lat, lon, category, radius }) => {
  const params = {
    lat,
    lon,
    category,
  };

  if (radius) {
    params.radius = radius;
  }

  const response = await apiClient.get("/nearby-places/", { params });
  return response.data;
};
