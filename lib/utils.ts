import {
  ALLOWED_CONTENT_TYPES,
  EXTENSION_TO_MIME,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
} from './constants';

export interface UploadedFileInfo {
  url: string;
  pathname: string;
  originalName: string;
  size: number;
  contentType: string;
  uploadedAt: string;
}

export interface ApiResponse<T = undefined> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export type FileCategory = 'archive' | 'document' | 'video' | 'image' | 'audio' | 'file';

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';

  const k = 1024;
  const dm = Math.max(0, decimals);
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const value = bytes / Math.pow(k, i);

  return `${value.toFixed(i === 0 ? 0 : value >= 100 ? 1 : dm)} ${units[i]}`;
}

export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1 || lastDot === fileName.length - 1) return '';
  return fileName.slice(lastDot + 1).toLowerCase();
}

export function normalizeMimeType(fileName: string, reportedType: string): string {
  const trimmed = reportedType.trim().toLowerCase();
  if (trimmed) return trimmed;

  const ext = getFileExtension(fileName);
  return EXTENSION_TO_MIME[ext] ?? '';
}

export function isAllowedMimeType(mimeType: string): boolean {
  const normalized = mimeType.trim().toLowerCase();
  if (!normalized) return false;

  // Guard against malformed or overly generic MIME strings
  if (!/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(normalized)) {
    return false;
  }

  return ALLOWED_CONTENT_TYPES.some((pattern) => {
    if (pattern.endsWith('/*')) {
      const prefix = pattern.slice(0, -1); // includes trailing slash
      return normalized.startsWith(prefix);
    }
    return normalized === pattern;
  });
}

export function getFileCategory(contentType: string, fileName?: string): FileCategory {
  const mime = normalizeMimeType(fileName ?? '', contentType);
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'document';
  if (
    mime === 'application/zip' ||
    mime === 'application/x-zip-compressed' ||
    mime === 'multipart/x-zip' ||
    mime === 'application/vnd.rar' ||
    mime === 'application/x-rar-compressed' ||
    mime === 'application/x-rar' ||
    mime === 'application/x-7z-compressed'
  ) {
    return 'archive';
  }
  return 'file';
}

export function validateFileForUpload(file: File): {
  valid: boolean;
  contentType?: string;
  error?: string;
} {
  if (!file) {
    return { valid: false, error: 'Please select a file to upload.' };
  }

  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty and cannot be uploaded.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the maximum allowed size of ${MAX_FILE_SIZE_LABEL} (${formatBytes(file.size)} selected).`,
    };
  }

  const normalizedType = normalizeMimeType(file.name, file.type);
  if (!normalizedType || !isAllowedMimeType(normalizedType)) {
    return {
      valid: false,
      error:
        'Unsupported file type. Allowed formats: ZIP, RAR, 7Z, PDF, MP4, images, and audio files.',
    };
  }

  return { valid: true, contentType: normalizedType };
}

export function formatTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatFriendlyContentType(contentType: string, fileName?: string): string {
  const mime = normalizeMimeType(fileName ?? '', contentType);
  if (!mime) return 'Unknown type';

  const friendlyMap: Record<string, string> = {
    'application/zip': 'ZIP Archive',
    'application/x-zip-compressed': 'ZIP Archive',
    'multipart/x-zip': 'ZIP Archive',
    'application/vnd.rar': 'RAR Archive',
    'application/x-rar-compressed': 'RAR Archive',
    'application/x-rar': 'RAR Archive',
    'application/x-7z-compressed': '7Z Archive',
    'application/pdf': 'PDF Document',
    'video/mp4': 'MP4 Video',
  };

  if (friendlyMap[mime]) return `${friendlyMap[mime]} (${mime})`;
  return mime;
}

export function sanitizeUploadFileName(fileName: string): string {
  // Remove path separators and control characters while keeping readable names
  const base = fileName.replace(/[\\/]/g, '_').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return base || 'upload';
}
