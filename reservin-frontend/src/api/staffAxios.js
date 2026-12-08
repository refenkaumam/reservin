import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const staffApi = axios.create({
  baseURL: API_BASE_URL,
});

// Token staff disimpan terpisah dari token customer supaya orang bisa
// login sebagai customer & staff di browser yang sama tanpa bentrok.
staffApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("reservin_staff_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default staffApi;
