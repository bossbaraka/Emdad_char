import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_FILE = /\.(?:png|jpg|jpeg|svg|webp|avif|ico|css|js|map|txt|xml|webmanifest)$/i;
const LOCALES = ["ar", "en"] as const;

/**
 * Resolve the externally visible origin.
 *
 * The app runs behind a proxy that terminates TLS, so `request.nextUrl` carries
 * the internal listen address (127.0.0.1:3000). Building a redirect from it
 * produces a URL the browser cannot reach — the page appears broken. The
 * forwarded headers are what the browser actually asked for, so they win.
 */
function externalUrl(request: NextRequest, pathname: string) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost?.split(",")[0]?.trim() || request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1") ? "http" : "https");

  if (!host) {
    const fallback = request.nextUrl.clone();
    fallback.pathname = pathname;
    return fallback;
  }

  const url = new URL(pathname, `${proto}://${host}`);
  // Preserve the query string (filters, donation designations, etc.).
  url.search = request.nextUrl.search;
  return url;
}

/**
 * Tell the root layout which direction to document.
 *
 * A single app/layout.tsx must own `<html>`, but it has no access to the URL
 * segment that decides the language. The middleware stamps the resolved
 * locale onto the request so the root layout can emit `lang`/`dir` in the
 * first byte of HTML instead of leaving English pages inside
 * `<html lang="ar" dir="rtl">`. Admin is always English and LTR.
 */
function withLocaleHeader(request: NextRequest, locale: "ar" | "en") {
  const headers = new Headers(request.headers);
  headers.set("x-emdad-locale", locale);
  return NextResponse.next({ request: { headers } });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api") || pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Guard the admin area at the edge so the redirect is built from the public
  // origin. Doing it in a Server Component would emit a redirect against the
  // internal listen address, which the browser cannot follow.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (request.cookies.get("emdad_session")?.value) return withLocaleHeader(request, "en");
    if (pathname === "/admin/login") return withLocaleHeader(request, "en");
    return NextResponse.redirect(externalUrl(request, "/admin/login"));
  }

  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return withLocaleHeader(request, pathname.startsWith("/en") ? "en" : "ar");

  // Locale detection: cookie wins, then Accept-Language, then Arabic default.
  const cookieLocale = request.cookies.get("emdad_locale")?.value;
  const header = request.headers.get("accept-language") ?? "";
  const detected =
    (cookieLocale && (LOCALES as readonly string[]).includes(cookieLocale) ? cookieLocale : null) ??
    (header.toLowerCase().includes("en") && !header.toLowerCase().startsWith("ar") ? "en" : null) ??
    "ar";

  const target = `/${detected}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(externalUrl(request, target));
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
