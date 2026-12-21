export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Escapes user input before using it inside a RegExp (prevents ReDoS / regex injection). */
export const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const isObjectId = (value: string): boolean => /^[a-f\d]{24}$/i.test(value);
