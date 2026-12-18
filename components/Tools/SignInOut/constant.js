import { resolveStrapiApiRoot } from "../../../src/config.js";

export const AVATAR_API = "https://ui-avatars.com/api";
export const API = resolveStrapiApiRoot(process.env.NEXT_PUBLIC_STRAPI_API_URL);
export const AUTH_TOKEN = "authToken";
export const BEARER = "Bearer";
export const USER = "user";
