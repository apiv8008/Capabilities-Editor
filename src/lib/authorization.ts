/**
 * Authorization module — role checks, ownership checks, and the AuthorizationError class.
 *
 * All functions are pure and synchronous (no Prisma calls, no async).
 * They throw AuthorizationError with descriptive messages on failure.
 */

export type UserRole = 'pm' | 'editor';

export class AuthorizationError extends Error {
  name = 'AuthorizationError' as const;

  constructor(message: string) {
    super(message);
  }
}

/**
 * Throws AuthorizationError if `userRole` is not in the `allowed` set.
 */
export function requireRole(userRole: string, allowed: UserRole[]): void {
  if (!allowed.includes(userRole as UserRole)) {
    throw new AuthorizationError(
      `Role '${userRole}' is not authorized. Required: ${allowed.join(' | ')}`
    );
  }
}

/**
 * Shorthand: throws if the user is not an editor.
 */
export function requireEditorRole(userRole: string): void {
  requireRole(userRole, ['editor']);
}

/**
 * Returns silently if the user is an editor (editors can access any resource).
 * Otherwise throws AuthorizationError if `userId` does not match `ownerId`.
 */
export function requireOwnershipOrEditor(
  userId: string,
  ownerId: string,
  userRole: string
): void {
  if (userRole === 'editor') return;
  if (userId !== ownerId) {
    throw new AuthorizationError(
      'Access denied: you must be the owner or an editor to perform this action'
    );
  }
}
