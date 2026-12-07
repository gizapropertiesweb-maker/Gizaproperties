export function getAllowedOrigins(request) {
  const origins = new Set();

  for (const value of String(process.env.CLIENT_ORIGIN || "").split(",")) {
    const trimmed = value.trim();
    if (!trimmed) continue;

    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed environment entries; do not allow the entire origin set.
    }
  }

  if (process.env.NODE_ENV === "production") {
    origins.add("https://gizaproperties.vercel.app");
    origins.add("https://gizaproperties.onrender.com");
  } else {
    origins.add("http://localhost:5173");
    origins.add("http://127.0.0.1:5173");
  }

  if (request?.get?.("host")) {
    origins.add(`${request.protocol}://${request.get("host")}`);
  }

  return origins;
}

export function isRequestOriginAllowed(request) {
  const origin = request.get("origin");
  if (!origin) return false;
  return getAllowedOrigins(request).has(origin);
}
