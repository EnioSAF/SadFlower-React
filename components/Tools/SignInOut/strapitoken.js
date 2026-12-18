import { AUTH_TOKEN, USER } from "./constant.js";

export function getToken() {
  return typeof window === "undefined"
    ? null
    : window.localStorage.getItem(AUTH_TOKEN);
}

export function clearLegacyAccountData() {
  if (typeof window === "undefined") return;

  for (const key of [USER, "SADGOTCHU_ID", "sadGotchu", "lastUpdateTime", "persist:root"]) {
    window.localStorage.removeItem(key);
  }
}

export function setToken(token) {
  window.localStorage.setItem(AUTH_TOKEN, token);
}

export function clearSession() {
  if (typeof window === "undefined") return;

  window.localStorage.removeItem(AUTH_TOKEN);
  clearLegacyAccountData();
}
