/**
 * The member of a discriminated union whose type field is T.
 * Written as a map lookup so that registries keyed by the type field type-check.
 */
export type OfType<Union extends { type: string }, T extends Union['type']> = {
  [Member in Union as Member['type']]: Member
}[T]
