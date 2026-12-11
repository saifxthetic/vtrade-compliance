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

export const deleteAuthorisation = async (id) =>
  (await api.delete(`/authorisations/${id}`)).data;

export const getReportSummary = async (params = {}) =>
  (await api.get("/reports/summary", { params })).data;

export const getDealerReports = async (params = {}) =>
  (await api.get("/reports/dealers", { params })).data;

export const getClientReports = async (params = {}) =>
  (await api.get("/reports/clients", { params })).data;

export const getViolationReports = async (params = {}) =>
  (await api.get("/reports/violations", { params })).data;

export const getAuditLogs = async (params = {}) =>
  (await api.get("/audit-logs", { params })).data;

export const getAuditSummary = async () =>
  (await api.get("/audit-logs/summary")).data;

export const getSettings = async () =>
  (await api.get("/settings")).data;

export const updateSettings = async (settings) =>
  (await api.patch("/settings", settings)).data;

export default api;