const config = {
  api: "https://sadflower-server-3c85453c8087.herokuapp.com",
};

export function resolveStrapiApiRoot(value) {
  const base = (value?.trim() || config.api).replace(/\/+$/, "");
  return base.endsWith("/api") ? base : `${base}/api`;
}

export default config;
