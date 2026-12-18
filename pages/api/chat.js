// Keep a clear response for older tabs while the public bot has no shared quota.
export const config = { api: { bodyParser: false } };

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  return res.status(503).json({ error: "Chat temporarily unavailable" });
}
