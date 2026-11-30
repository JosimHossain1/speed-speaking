import { Errors } from "./errors";

/**
 * Reusable authorization guard enforcing that a resource belongs to the
 * authenticated user derived from the verified JWT.
 */
export function assertOwnership(
  ownerId: string | null | undefined,
  currentUserId: string | undefined,
  resourceLabel: string
): void {
  if (!currentUserId || ownerId !== currentUserId) {
    throw Errors.forbidden(`You do not have permission to access this ${resourceLabel}`);
  }
}
