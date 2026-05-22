export function corsHeaders(origin: string | null): HeadersInit {
  const allowed =
    origin &&
    (origin.startsWith("chrome-extension://") ||
      origin.includes("localhost") ||
      origin.includes("vercel.app"));
  return {
    "Access-Control-Allow-Origin": allowed && origin ? origin : "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}
