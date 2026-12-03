export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (what = "Record") => new AppError("NOT_FOUND", `${what} not found`, 404);
export const forbidden = (msg = "Insufficient permission") => new AppError("FORBIDDEN", msg, 403);
export const unauthorized = (msg = "Authentication required") => new AppError("UNAUTHORIZED", msg, 401);

export function errorResponse(error: unknown) {
  const isApp = error instanceof AppError;
  const status = isApp ? error.status : 500;
  const message = isApp ? error.message : "Unexpected error";
  if (!isApp) console.error("[unhandled]", error);
  return Response.json({ error: { code: isApp ? error.code : "INTERNAL_ERROR", message } }, { status });
}
