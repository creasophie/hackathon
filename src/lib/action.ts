/**
 * Shared shape returned by every server action used with useActionState.
 * Keep it serialisable.
 */
export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Optional id of a created record, e.g. to redirect or highlight. */
  id?: string;
};

export const initialActionState: ActionState = {};
