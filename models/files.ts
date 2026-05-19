import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFile extends Document {
  filename: string;
  blobUrl: string;
  mimeType: string | null;
  size: number;
  uploadedAt: Date;
  uploaderId?: string | null;
  fileHash: string;
  status: "uploaded" | "queued" | "indexing" | "indexed" | "deleted" | "error";
  chunked: boolean;
  chunksCount?: number;
  metadata?: Record<string, any>;
}

const FileSchema: Schema<IFile> = new Schema<IFile>(
  {
    filename: { type: String, required: true },
    blobUrl: { type: String, required: true },
    mimeType: { type: String, default: null },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
    uploaderId: { type: String, default: null },
    fileHash: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["uploaded", "queued", "indexing", "indexed", "deleted", "error"],
      default: "uploaded",
    },
    chunked: { type: Boolean, default: false },
    chunksCount: { type: Number, default: 0 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const FileModel: Model<IFile> =
  mongoose.models.File || mongoose.model<IFile>("File", FileSchema);
