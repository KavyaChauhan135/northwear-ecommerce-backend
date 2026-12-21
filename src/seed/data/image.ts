/** Builds an Unsplash CDN URL for a photo id. */
export const unsplash = (photoId: string, width = 800): string =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${width}&q=80`;
