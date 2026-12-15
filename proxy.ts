import { NextResponse, type NextRequest } from "next/server";

/** Per-request CSP nonce + security headers. Authorization itself is enforced server-side in every page/action. */
export function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const https = (process.env.SITE_URL || "").startsWith("https://");
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self' https://payment.zarinpal.com https://sandbox.zarinpal.com",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const has = req.cookies.has("kk_admin") || req.cookies.has("__Host-kk_admin");
    if (!has) return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  const reqHeaders = new Headers(req.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set("content-security-policy", csp);
  if (!dev && https) res.headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  if (pathname.startsWith("/admin") || pathname.startsWith("/account") || pathname.startsWith("/checkout")) {
    res.headers.set("x-robots-tag", "noindex, nofollow");
    res.headers.set("cache-control", "no-store");
  }
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|media/|fonts/|brand/|icon.png|apple-icon.png|favicon.ico|robots.txt|sitemap.xml).*)" }],
};
