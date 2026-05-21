// Centralised axios instance that auto-injects license headers from localStorage
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Configure DEFAULT axios so all calls in the app auto-include headers
axios.interceptors.request.use((config) => {
  const url = config.url || "";
  if (url.includes("/api/") || url.startsWith(API)) {
    const key = localStorage.getItem("vxotm_license_key");
    const hwid = localStorage.getItem("vxotm_hwid");
    if (key && !config.headers["X-License-Key"]) config.headers["X-License-Key"] = key;
    if (hwid && !config.headers["X-HWID"]) config.headers["X-HWID"] = hwid;
    const adminToken = localStorage.getItem("vxotm_admin_token");
    if (adminToken && url.includes("/admin") && !config.headers["Authorization"]) {
      config.headers["Authorization"] = `Bearer ${adminToken}`;
    }
  }
  return config;
});

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const key = localStorage.getItem("vxotm_license_key");
  const hwid = localStorage.getItem("vxotm_hwid");
  if (key) config.headers["X-License-Key"] = key;
  if (hwid) config.headers["X-HWID"] = hwid;
  const adminToken = localStorage.getItem("vxotm_admin_token");
  if (adminToken && (config.url || "").includes("/admin")) {
    config.headers["Authorization"] = `Bearer ${adminToken}`;
  }
  return config;
});

export function getOrCreateHWID() {
  let hwid = localStorage.getItem("vxotm_hwid");
  if (!hwid) {
    hwid = "WEB-" + Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    localStorage.setItem("vxotm_hwid", hwid);
  }
  return hwid;
}

export function saveLicenseKey(key) { localStorage.setItem("vxotm_license_key", key); }
export function getLicenseKey() { return localStorage.getItem("vxotm_license_key") || ""; }
export function clearLicense() { localStorage.removeItem("vxotm_license_key"); }
export function saveAdminToken(t) { localStorage.setItem("vxotm_admin_token", t); }
export function getAdminToken() { return localStorage.getItem("vxotm_admin_token") || ""; }
export function clearAdminToken() { localStorage.removeItem("vxotm_admin_token"); }
