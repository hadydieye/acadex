/**
 * Hiérarchie d'erreurs applicatives (ARCHITECTURE §5) et codes normalisés
 * (CONTRATS_DONNEES_API §5). Les services lèvent des AppError ; la frontière
 * (Server Action / Route Handler) les convertit en ActionResult ou réponse HTTP.
 */
export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'UNPROCESSABLE',
  'PAYLOAD_TOO_LARGE',
  'QUOTA_EXCEEDED',
  'UNSUPPORTED_FORMAT',
  'EXTERNAL_ERROR',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  PAYLOAD_TOO_LARGE: 413,
  QUOTA_EXCEEDED: 429,
  UNSUPPORTED_FORMAT: 415,
  EXTERNAL_ERROR: 502,
  INTERNAL_ERROR: 500,
};

export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly subCode: string | undefined;
  readonly fieldErrors: FieldErrors | undefined;

  constructor(
    code: ErrorCode,
    message: string,
    options: { subCode?: string; fieldErrors?: FieldErrors; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.subCode = options.subCode;
    this.fieldErrors = options.fieldErrors;
  }

  get status(): number {
    return HTTP_STATUS[this.code];
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fieldErrors?: FieldErrors) {
    super('VALIDATION_ERROR', message, { fieldErrors });
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Votre session a expiré. Reconnectez-vous.') {
    super('UNAUTHORIZED', message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Accès refusé.', subCode?: string) {
    super('FORBIDDEN', message, { subCode });
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Cet élément n'existe plus.") {
    super('NOT_FOUND', message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string, subCode?: string) {
    super('CONFLICT', message, { subCode });
    this.name = 'ConflictError';
  }
}

export class UnprocessableError extends AppError {
  constructor(message: string, subCode?: string) {
    super('UNPROCESSABLE', message, { subCode });
    this.name = 'UnprocessableError';
  }
}

export class ExternalQuotaError extends AppError {
  constructor(message = 'Quota atteint.') {
    super('QUOTA_EXCEEDED', message);
    this.name = 'ExternalQuotaError';
  }
}

export const GENERIC_ERROR_MESSAGE = 'Une erreur inattendue est survenue. Réessayez.';
