import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_FILE = /\.(?:png|jpg|jpeg|svg|webp|avif|ico|css|js|map|txt|xml|webmanifest)$/i;
const LOCALES = ["ar", "en"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  // Locale detection: cookie wins, then Accept-Language, then Arabic default.
  const cookieLocale = request.cookies.get("emdad_locale")?.value;
  const header = request.headers.get("accept-language") ?? "";
  const detected =
    (cookieLocale && LOCALES.includes(cookieLocale) ? cookieLocale : null) ??
    (header.toLowerCase().includes("en") && !header.toLowerCase().startsWith("ar") ? "en" : null) ??
    "ar";

  const url = request.nextUrl.clone();
  url.pathname = `/${detected}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
