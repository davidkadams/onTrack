/**
 * Minimal user stub. Not exercised by the MVP UI at all — there are no
 * accounts yet — but `Workout.ownerId` / `Session.ownerId` need a real type
 * to point at so adding auth later is additive (fill in `ownerId`, don't
 * reshape the models).
 */
export interface User {
  id: string;
  displayName: string;
  createdAt: string; // ISO 8601
}
