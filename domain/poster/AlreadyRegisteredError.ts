/**
 * Thrown when registering a poster that already has a registration: the first
 * registration wins (see ADR-0016). It has no message: the register page shows
 * its own text, which says nothing about the existing registration.
 */
export class AlreadyRegisteredError extends Error {
  constructor() {
    super();
    this.name = "AlreadyRegisteredError";
  }
}
