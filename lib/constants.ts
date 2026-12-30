export const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 524,288,000 bytes (500 MiB)
export const MAX_FILE_SIZE_LABEL = '500 MB';

export const AUTH_SESSION_STORAGE_KEY = 'dropvault_authenticated';
export const ACTIVE_SHARE_STORAGE_KEY = 'dropvault_active_share';

export const SESSION_COOKIE_NAME = 'dropvault_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

export const ARCHIVE_MIME_TYPES = [
  'application/zip',
  'application/x-zip-compressed',
  'multipart/x-zip',
  'application/vnd.rar',
  'application/x-rar-compressed',
  'application/x-rar',
  'application/x-7z-compressed',
] as const;

export const DOCUMENT_MIME_TYPES = ['application/pdf'] as const;

export const VIDEO_MIME_TYPES = ['video/mp4'] as const;

/**
 * Exact and wildcard MIME types permitted by Vercel Blob client upload tokens.
 * Note: wildcard entries (`image/*`, `audio/*`) are supported by @vercel/blob.
 */
export const ALLOWED_CONTENT_TYPES: string[] = [
  ...ARCHIVE_MIME_TYPES,
  ...DOCUMENT_MIME_TYPES,
  ...VIDEO_MIME_TYPES,
  'image/*',
  'audio/*',
];

/**
 * Fallback MIME types used strictly when a browser/OS reports an empty
 * `file.type` for a supported extension (common for .rar and .7z on Windows).
 */
export const EXTENSION_TO_MIME: Record<string, string> = {
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  heic: 'image/heic',
  heif: 'image/heif',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  flac: 'audio/flac',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  weba: 'audio/webm',
  opus: 'audio/opus',
};

export const ACCEPT_ATTRIBUTE = [
  '.zip',
  '.rar',
  '.7z',
  '.pdf',
  '.mp4',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.rar',
  'application/x-rar-compressed',
  'application/x-7z-compressed',
  'application/pdf',
  'video/mp4',
  'image/*',
  'audio/*',
].join(',');

export const SUPPORTED_FORMAT_GROUPS = [
  { label: 'Archives', formats: 'ZIP, RAR, 7Z' },
  { label: 'Documents', formats: 'PDF' },
  { label: 'Video', formats: 'MP4' },
  { label: 'Images', formats: 'All images' },
  { label: 'Audio', formats: 'All audio' },
] as const;

export const ALLOWED_BLOB_HOST_SUFFIX = '.blob.vercel-storage.com';
