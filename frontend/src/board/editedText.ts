interface EditedTextOptions {
  /** True when an empty text is not a valid value, as for a title. */
  required: boolean
}

/** Returns the trimmed text to send after an edit, or null when nothing should be sent. A text that is unchanged, or empty where one is required, gives null. */
export function getTextToSave(
  current: string,
  typed: string,
  { required }: EditedTextOptions,
): string | null {
  const trimmed = typed.trim()
  if (trimmed === current) return null
  if (required && trimmed === '') return null
  return trimmed
}
