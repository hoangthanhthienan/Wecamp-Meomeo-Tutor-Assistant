import { authClient } from "../lib/supabase";

export type StorageBucket = "class-covers" | "avatars" | "materials";

const MAX_FILE_SIZE: Record<StorageBucket, number> = {
  "class-covers": 2 * 1024 * 1024,
  avatars: 1 * 1024 * 1024,
  materials: 10 * 1024 * 1024,
};

const ACCEPT: Record<StorageBucket, string[]> = {
  "class-covers": ["image/jpeg", "image/png", "image/webp"],
  avatars: ["image/jpeg", "image/png", "image/webp"],
  materials: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
};

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function validateFile(file: File, bucket: StorageBucket): void {
  const maxSize = MAX_FILE_SIZE[bucket];
  if (file.size > maxSize) {
    const mb = (maxSize / (1024 * 1024)).toFixed(0);
    throw new StorageError(`File size exceeds ${mb} MB limit.`);
  }
  const accepted = ACCEPT[bucket];
  if (!accepted.includes(file.type)) {
    throw new StorageError(`File type "${file.type}" is not supported.`);
  }
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function buildPath(userId: string, file: File): string {
  const fromName = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : undefined;
  const ext = MIME_EXT[file.type] ?? (fromName && /^[a-z0-9]{1,8}$/.test(fromName) ? fromName : "jpg");
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  return `${userId}/${ts}-${rand}.${ext}`;
}

export async function uploadFile(
  bucket: StorageBucket,
  file: File,
): Promise<{ path: string; publicUrl: string }> {
  validateFile(file, bucket);

  const client = authClient();
  const { data: session } = await client.auth.getSession();
  const userId = session.session?.user?.id;
  if (!userId) throw new StorageError("Not authenticated.");

  const path = buildPath(userId, file);

  const { error } = await client.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) throw new StorageError(error.message);

  const { data: urlData } = client.storage.from(bucket).getPublicUrl(path);

  return { path, publicUrl: urlData.publicUrl };
}

export async function deleteFile(bucket: StorageBucket, path: string): Promise<void> {
  const client = authClient();
  const { error } = await client.storage.from(bucket).remove([path]);
  if (error) throw new StorageError(error.message);
}

export function getPublicUrl(bucket: StorageBucket, path: string): string {
  const client = authClient();
  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export function getAcceptString(bucket: StorageBucket): string {
  return ACCEPT[bucket].join(",");
}

export function getMaxSizeMB(bucket: StorageBucket): number {
  return MAX_FILE_SIZE[bucket] / (1024 * 1024);
}
