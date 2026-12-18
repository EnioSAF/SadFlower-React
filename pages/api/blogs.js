import apiSecurity from '../../lib/server/api-security.js';
import { resolveStrapiApiRoot } from '../../src/config.js';

const STRAPI_API_ROOT = resolveStrapiApiRoot(
  process.env.STRAPI_API_URL || process.env.NEXT_PUBLIC_STRAPI_API_URL,
);

const STRAPI_API_TOKEN =
  process.env.STRAPI_KEY || process.env.REACT_APP_STRAPI_API_KEY;
const { buildBlogQuery } = apiSecurity;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const headers = {};
  if (STRAPI_API_TOKEN) {
    headers.Authorization = `Bearer ${STRAPI_API_TOKEN}`;
  }

  try {
    const query = buildBlogQuery(req.query);
    const response = await fetch(`${STRAPI_API_ROOT}/blogs?${query}`, {
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return res.status(502).json({ error: "Failed to fetch blogs" });
    const data = await response.json();

    return res.status(200).json(data);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    console.error("Failed to fetch blogs from Strapi:", error);
    return res.status(502).json({ error: "Failed to fetch blogs" });
  }
}
