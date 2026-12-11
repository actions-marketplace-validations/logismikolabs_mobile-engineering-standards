// App-level error type. UI shows `userMessage`; logs keep `meta` on the
// developer side. Never surface raw server or native error text to users.
export class AppError extends Error {
  readonly userMessage: string;
  readonly meta?: Record<string, unknown>;

  constructor(userMessage: string, meta?: Record<string, unknown>, cause?: unknown) {
    super(userMessage, cause !== undefined ? { cause } : undefined);
    this.name = 'AppError';
    this.userMessage = userMessage;
    this.meta = meta;
  }
}

export function toAppError(error: unknown, fallback = 'Something went wrong. Please try again.'): AppError {
  if (error instanceof AppError) return error;
  return new AppError(fallback, undefined, error);
}
