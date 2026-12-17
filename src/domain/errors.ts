export type ErrorCode =
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'STORAGE_UNAVAILABLE'
  | 'WIPE_INCOMPLETE'
  | 'CORRUPT_DATA';
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message = 'Your change could not be saved. You can try again.',
  ) {
    super(message);
  }
}
