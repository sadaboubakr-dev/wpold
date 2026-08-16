import { supabase } from './supabaseClient';
import { parseJsonSafe } from './apiUtils';

export interface StorageFile {
  name: string;
  id?: string;
  updated_at?: string;
  created_at?: string;
  last_accessed_at?: string;
  metadata?: Record<string, any>;
  size?: number;
  publicUrl?: string;
  path?: string;
}

export interface BucketInfo {
  id: string;
  name: string;
  owner?: string;
  public: boolean;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_STORAGE_BUCKETS = ['documents', 'factures', 'attachments', 'backups'];

/**
 * Get list of all storage buckets in Supabase
 */
export async function listBuckets(): Promise<{ data: BucketInfo[] | null; error: any }> {
  try {
    const { data, error } = await supabase.storage.listBuckets();
    if (error) {
      // Fallback via server API endpoint if direct Supabase client call fails
      const res = await fetch('/api/storage/buckets', {
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        const json = await parseJsonSafe<any>(res);
        return { data: json?.buckets || [], error: null };
      }
      return { data: null, error };
    }
    return { data: data as BucketInfo[], error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Ensure a bucket exists or create it if missing
 */
export async function ensureBucketExists(bucketName: string, isPublic = true): Promise<boolean> {
  try {
    const { data: buckets } = await listBuckets();
    if (buckets && buckets.some((b) => b.id === bucketName || b.name === bucketName)) {
      return true;
    }
    
    // Attempt creation via Supabase Client
    const { error } = await supabase.storage.createBucket(bucketName, {
      public: isPublic,
      fileSizeLimit: 52428800, // 50MB limit
    });

    if (error) {
      // Fallback via server API
      const res = await fetch('/api/storage/buckets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: bucketName, public: isPublic }),
      });
      return res.ok;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Get Public URL for a file stored in Supabase Storage
 */
export function getPublicStorageUrl(bucketName: string, path: string): string {
  try {
    const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
    if (data?.publicUrl) {
      return data.publicUrl;
    }
  } catch (_) {}
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://vtebnrysnzasnsyoynqf.supabase.co';
  return `${supabaseUrl}/storage/v1/object/public/${bucketName}/${path}`;
}

/**
 * Upload a file directly to Supabase Storage bucket
 */
export async function uploadFileToSupabase(
  bucketName: string,
  filePath: string,
  file: File | Blob,
  options: { contentType?: string; upsert?: boolean } = { upsert: true }
): Promise<{ path: string | null; publicUrl: string | null; error: any }> {
  try {
    // 1. Try direct Supabase client upload
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: options.upsert ?? true,
        contentType: options.contentType || (file as File).type || 'application/octet-stream',
      });

    if (error) {
      console.warn('Direct client Supabase upload failed, falling back to server API proxy:', error.message);
      // Fallback to server endpoint
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', bucketName);
      formData.append('path', filePath);

      const res = await fetch('/api/storage/upload', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });

      if (!res.ok) {
        const errJson = await parseJsonSafe<any>(res);
        return { path: null, publicUrl: null, error: errJson?.error || 'Server upload failed' };
      }

      const resJson = await parseJsonSafe<any>(res);
      return {
        path: resJson?.path || filePath,
        publicUrl: resJson?.publicUrl || getPublicStorageUrl(bucketName, filePath),
        error: null,
      };
    }

    const publicUrl = getPublicStorageUrl(bucketName, data.path);
    return { path: data.path, publicUrl, error: null };
  } catch (err: any) {
    return { path: null, publicUrl: null, error: err.message || err };
  }
}

/**
 * List files inside a Supabase Storage bucket/folder
 */
export async function listStorageFiles(
  bucketName: string,
  folderPath = ''
): Promise<{ files: StorageFile[]; error: any }> {
  try {
    const { data, error } = await supabase.storage.from(bucketName).list(folderPath, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    });

    if (error) {
      // Fallback via server API
      const res = await fetch(`/api/storage/files?bucket=${encodeURIComponent(bucketName)}&path=${encodeURIComponent(folderPath)}`, {
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        const json = await parseJsonSafe<any>(res);
        return { files: json?.files || [], error: null };
      }
      return { files: [], error };
    }

    const formattedFiles: StorageFile[] = (data || []).map((item) => {
      const fullPath = folderPath ? `${folderPath}/${item.name}` : item.name;
      return {
        name: item.name,
        id: item.id,
        created_at: item.created_at,
        updated_at: item.updated_at,
        last_accessed_at: item.last_accessed_at,
        metadata: item.metadata,
        size: item.metadata?.size || 0,
        path: fullPath,
        publicUrl: getPublicStorageUrl(bucketName, fullPath),
      };
    });

    return { files: formattedFiles, error: null };
  } catch (err: any) {
    return { files: [], error: err.message || err };
  }
}

/**
 * Delete file from Supabase Storage
 */
export async function deleteStorageFile(bucketName: string, filePath: string): Promise<{ success: boolean; error: any }> {
  try {
    const { error } = await supabase.storage.from(bucketName).remove([filePath]);
    if (error) {
      const res = await fetch('/api/storage/files', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bucket: bucketName, path: filePath }),
      });
      return { success: res.ok, error: res.ok ? null : 'Failed to delete' };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || err };
  }
}

/**
 * Download file blob from Supabase Storage
 */
export async function downloadStorageFile(bucketName: string, filePath: string): Promise<{ blob: Blob | null; error: any }> {
  try {
    const { data, error } = await supabase.storage.from(bucketName).download(filePath);
    if (error) {
      const publicUrl = getPublicStorageUrl(bucketName, filePath);
      const res = await fetch(publicUrl);
      if (res.ok) {
        const blob = await res.blob();
        return { blob, error: null };
      }
      return { blob: null, error };
    }
    return { blob: data, error: null };
  } catch (err: any) {
    return { blob: null, error: err };
  }
}
