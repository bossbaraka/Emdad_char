import { AppError } from "@/lib/errors";

function firstHeader(value: string | null): string | null {
  return value?.split(",")[0]?.trim() || null;
}

/**
 * Resolves the public origin for provider redirects. APP_URL is authoritative
 * in production; forwarded headers keep local and Arena previews working.
 */
export function getAppOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch {
      // Fail closed below rather than sending a malformed provider redirect.
    }
    throw new AppError("CONFIGURATION_ERROR", "APP_URL is invalid", 500);
  }

  const host = firstHeader(request.headers.get("x-forwarded-host")) ?? firstHeader(request.headers.get("host"));
  if (!host || /[\s/\\]/.test(host)) throw new AppError("CONFIGURATION_ERROR", "Unable to resolve application origin", 500);

  const forwardedProto = firstHeader(request.headers.get("x-forwarded-proto"));
  const proto = forwardedProto ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  if (proto !== "http" && proto !== "https") throw new AppError("CONFIGURATION_ERROR", "Invalid application protocol", 500);

  try {
    return new URL(`${proto}://${host}`).origin;
  } catch {
    throw new AppError("CONFIGURATION_ERROR", "Unable to resolve application origin", 500);
  }
}
