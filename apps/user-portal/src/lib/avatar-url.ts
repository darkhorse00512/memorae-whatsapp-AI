/**
 * Convert Cloudflare R2 storage URL to public dev URL for avatars
 * 
 * Storage URL format: https://151793185a75c090e0ada1d64450f980.r2.cloudflarestorage.com/users/...
 * Public URL format: https://pub-44e98d05997745ea858e5f26d6ee8426.r2.dev/users/...
 */
export function convertAvatarUrlToPublic(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string' || url.trim() === '') {
    return null;
  }

  // Check if it's a storage URL that needs conversion
  // Pattern: https://151793185a75c090e0ada1d64450f980.r2.cloudflarestorage.com/...
  const storageUrlPattern = /^https:\/\/151793185a75c090e0ada1d64450f980\.r2\.cloudflarestorage\.com\/(.+)$/;
  const match = url.match(storageUrlPattern);

  if (match) {
    // Convert to public dev URL
    const path = match[1];
    return `https://pub-44e98d05997745ea858e5f26d6ee8426.r2.dev/${path}`;
  }

  // Also handle any other storage URLs with the same pattern
  // Pattern: https://<account-id>.r2.cloudflarestorage.com/...
  const genericStoragePattern = /^https:\/\/([a-f0-9]+)\.r2\.cloudflarestorage\.com\/(.+)$/;
  const genericMatch = url.match(genericStoragePattern);

  if (genericMatch) {
    // Convert to public dev URL (using the public dev account ID)
    const path = genericMatch[2];
    return `https://pub-44e98d05997745ea858e5f26d6ee8426.r2.dev/${path}`;
  }

  // If it's already a public URL or data URL, return as-is
  return url;
}

