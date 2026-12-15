export function isStringList(value, { maxItems, maxLength, minItems = 0 }) {
  return (
    Array.isArray(value) &&
    value.length >= minItems &&
    value.length <= maxItems &&
    value.every(
      (item) =>
        typeof item === 'string' && item.trim().length > 0 && item.trim().length <= maxLength,
    )
  );
}

export function isOptionalWebUrl(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || value.length > 300) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
