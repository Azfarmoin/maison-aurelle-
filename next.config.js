const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];
const sb = process.env.NEXT_PUBLIC_SUPABASE_URL || ""; const sbWs = sb.replace(/^http/, "ws");
const dev = process.env.NODE_ENV !== "production";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com data:", "img-src 'self' data: blob:", `connect-src 'self' ${sb} ${sbWs}`.trim(), "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'", ...(dev ? [] : ["upgrade-insecure-requests"])].join("; ");
headers.push({ key: "Content-Security-Policy", value: csp }, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, { key: "X-Permitted-Cross-Domain-Policies", value: "none" });
module.exports = { images: { unoptimized: true }, reactStrictMode: true, poweredByHeader: false, async headers() { return [{ source: "/:path*", headers }, { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] }]; } };
