// An error with an HTTP status code. Thrown from routes/services and
// turned into a JSON response by the error handler middleware.
class HttpError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

module.exports = HttpError;
