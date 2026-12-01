export const REQUEST_TIMEOUT_MESSAGE =
  "The request timed out. It may still have gone through, so check before retrying.";

export class RequestTimeoutError extends Error {
  constructor() {
    super(REQUEST_TIMEOUT_MESSAGE);
  }
}
