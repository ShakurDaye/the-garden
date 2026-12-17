// @ts-check
/**
 * Application error types. Services throw these; views turn them into friendly messages.
 * Messages are written for members — never include stack traces, tokens or private data.
 */
export class AppError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {Record<string,string>} [fields] field-level validation messages
   */
  constructor(code, message, fields) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.fields = fields || {};
  }
}
export class AuthenticationError extends AppError {
  constructor(message = 'Please log in to continue.') {
    super('unauthenticated', message);
  }
}
export class AuthorizationError extends AppError {
  constructor(message = 'You do not have permission to do that.') {
    super('forbidden', message);
  }
}
export class FeatureUnavailableError extends AppError {
  /** @param {string} featureKey */
  constructor(featureKey, message = 'This feature is not available right now.') {
    super('feature_unavailable', message);
    this.featureKey = featureKey;
  }
}
export class ValidationError extends AppError {
  /** @param {Record<string,string>} fields */
  constructor(fields, message = 'Please correct the highlighted fields.') {
    super('validation', message, fields);
  }
}
export class NotFoundError extends AppError {
  constructor(message = 'We could not find that.') {
    super('not_found', message);
  }
}
