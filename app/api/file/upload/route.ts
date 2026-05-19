// import { put } from '@vercel/blob';
// import { NextResponse } from 'next/server';

// export async function POST(req: Request): Promise<NextResponse> {
//   const formData = await req.formData();
//   const files = formData.getAll("files") as File[];  // ✅ Real files
//   async function uploadAllFiles(files: File[]) {
//     const uploadPromises = files.map((file) =>
//       put(file.name, file, {
//         access: "public", // or "private"
//         addRandomSuffix: true, // avoids collisions
//       })
//     );

//     const blobs = await Promise.all(uploadPromises);
//     return blobs.map((b) => b.url); // array of blob URLs
//   }
//   const blobUrls = await uploadAllFiles(files);
//   console.log(blobUrls); // ["https://blob.vercel-storage.com/abc...", "..."]

//   return NextResponse.json({ blobUrls });

// }








// app/api/upload/route.ts
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import crypto from "crypto";
import { getDb } from "@/lib/mongo"; // adjust path as needed
import type { FileMetadata } from "@/lib/types/files";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: Request) {
  const {userId}  = await auth()

  try {
    const formData = await req.formData();
    const receivedFiles = formData.getAll("files") as File[]; // real File objects

    if (!receivedFiles || receivedFiles.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const db = await getDb();
    const filesCol = db.collection("files");

    // helper: compute sha256 hex
    const hashBuffer = (buf: Buffer) => crypto.createHash("sha256").update(buf).digest("hex");

    const results: Array<{ status: string; file?: FileMetadata; message?: string }> = [];

    for (const file of receivedFiles) {
      // read file bytes
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // compute hash
      const fileHash = hashBuffer(buffer);

      // dedupe: check existence by fileHash
      const existing = await filesCol.findOne({ fileHash });
      if (existing) {
        results.push({ status: "skipped", file: existing as any, message: "file already exists (same hash)" });
        continue;
      }

      // upload to Vercel Blob
      // use addRandomSuffix to avoid collision, access can be "public" or "private"
      const uploadResp = await put(file.name, buffer, {
        access: "public",
        addRandomSuffix: true,
      });

      const blobUrl = uploadResp.url as string;

      // build metadata doc
      const metadata: any = {
        filename: file.name,
        blobUrl,
        mimeType: file.type || null,
        size: buffer.length,
        uploadedAt: new Date(),
        uploaderId: userId, // fill if you have an auth system: req.user?.id
        fileHash,
        status: "uploaded",
        chunked: false,
        chunksCount: 0,
        metadata: {}
      };

      // insert into Mongo
      const insertRes = await filesCol.insertOne(metadata);

      // attach _id and return
      metadata._id = insertRes.insertedId.toString();
      results.push({ status: "created", file: metadata });
    }

    return NextResponse.json({ ok: true, results });
  } catch (err: any) {
    console.error("upload error:", err);
    return NextResponse.json({ error: err.message || String(err) }, { status: 500 });
  }
}
