import type { FirebaseApp } from 'firebase/app';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

export const BGM_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const BGM_MAX_TRACKS = 5;
export const DEFAULT_BGM_URL = '/bgm.mp3';
export const BGM_COLLECTION = 'bgm_tracks';
export const BGM_SETTINGS_COLLECTION = 'settings';
export const BGM_SETTINGS_DOC_ID = 'bgm';
export const BGM_STORAGE_FOLDER = 'bgm';
export const BGM_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const FALLBACK_STORAGE_BUCKET = 'gs://studio-2162727345-cf90e.firebasestorage.app';

export interface BgmTrack {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  size: number;
  createdAt: number;
}

export interface BgmSettings {
  activeTrackId: string | null;
  activeUrl: string | null;
}

export function getBgmStorage(firebaseApp: FirebaseApp): FirebaseStorage {
  if (firebaseApp.options.storageBucket) {
    return getStorage(firebaseApp);
  }
  return getStorage(firebaseApp, FALLBACK_STORAGE_BUCKET);
}

export function validateMp3File(file: File): string | null {
  const isMp3Mime = file.type === 'audio/mpeg' || file.type === 'audio/mp3';
  const isMp3Ext = file.name.toLowerCase().endsWith('.mp3');

  if (!isMp3Mime && !isMp3Ext) {
    return 'Hanya file audio MP3 (.mp3) yang diperbolehkan.';
  }

  if (file.size > BGM_MAX_FILE_SIZE_BYTES) {
    return `Ukuran file maksimal 5 MB (file Anda ${formatFileSize(file.size)}).`;
  }

  if (file.size === 0) {
    return 'File MP3 kosong atau tidak valid.';
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
