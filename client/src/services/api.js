import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

export const getDashboardStats = async () =>
  (await api.get("/dashboard/stats")).data;

export const getOrders = async () =>
  (await api.get("/orders")).data;

export const getDealers = async () =>
  (await api.get("/dealers")).data;

export const getAuthorisations = async () =>
  (await api.get("/authorisations")).data;

export const getClients = async () =>
  (await api.get("/clients")).data;

export const createAuthorisation = async (data) =>
  (await api.post("/authorisations", data)).data;

export const updateAuthorisation = async (id, data) =>
  (await api.patch(`/authorisations/${id}`, data)).data;

export default api;