/**
 * Typed domain/business error mapped cleanly to HTTP 4xx responses in route handlers.
 */
export class DomainError extends Error {
  public readonly status: 400 | 404 | 409;

  constructor(message: string, status: 400 | 404 | 409 = 400) {
    super(message);
    this.name = "DomainError";
    this.status = status;
  }
}
