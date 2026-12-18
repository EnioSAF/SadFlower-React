import { API, BEARER } from "./constant.js";

export class StrapiRequestError extends Error {
  constructor(status) {
    super("La requête a échoué.");
    this.status = status;
  }
}

export async function requestStrapi(path, { method = "GET", token, body, signal, keepalive } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `${BEARER} ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    keepalive,
  });

  if (!response.ok) throw new StrapiRequestError(response.status);
  return response.json();
}

function readProfile(profile) {
  if (!(Number.isSafeInteger(profile?.id) && profile.id > 0) || typeof profile.username !== "string") {
    throw new Error("Réponse de compte invalide.");
  }
  const { id, username, email, avatar } = profile;
  return { id, username, email, avatar };
}

export async function authenticate(credentials, { register = false, signal } = {}) {
  const path = register ? "/auth/local/register" : "/auth/local";
  const result = await requestStrapi(path, { method: "POST", body: credentials, signal });
  const user = readProfile(result?.user);
  if (register && result.jwt == null) return { token: null, user };
  if (typeof result.jwt !== "string" || !result.jwt.trim()) {
    throw new Error("Réponse de connexion invalide.");
  }
  return { token: result.jwt, user };
}

export async function fetchProfile(token, signal) {
  return readProfile(await requestStrapi("/users/me", { token, signal }));
}

export async function updateProfile(token, changes) {
  return readProfile(await requestStrapi("/user/me", {
    method: "PUT",
    token,
    body: changes,
  }));
}
