/**
 * Fields every user-facing response is allowed to expose. Sensitive fields
 * (`password`, `tokenVersion`, reset-token fields, `profileImagePublicId`) stay
 * server-side.
 */
export const PUBLIC_USER_FIELDS =
  'name email role phone profileImage isActive createdAt updatedAt';
