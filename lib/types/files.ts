// types/file.ts
export interface FileMetadata {
  _id?: string;               // Mongo ObjectId string (set by DB)
  filename: string;
  blobUrl: string;
  mimeType: string | null;
  size: number;
  uploadedAt: Date;
  uploaderId?: string | null; // optional (if you have auth)
  fileHash: string;           // sha256 of file bytes
  status: "uploaded" | "queued" | "indexing" | "indexed" | "deleted" | "error";
  chunked: boolean;           // false until processed & chunked/embedded
  chunksCount?: number;       // filled after processing
  metadata?: Record<string, any>; // optional extra metadata
}
