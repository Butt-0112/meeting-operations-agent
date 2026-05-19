import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { loadFromBlob } from "@/app/ai/utils";

import { FileModel } from "@/models/files"
import { connectToDatabase } from "@/lib/mongo";
import { auth } from "@clerk/nextjs/server";
import {  vectorStore } from "@/app/ai/retriever";

// ✅ Load env vars
const MONGODB_URI = process.env.MONGO_URI!;
 
export async function POST(req) {
    const {userId} = await auth()
    const {meetingId} = await req.json()
    try {
         await connectToDatabase()
 
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        const unprocessedFiles = await FileModel.find({ chunked: false });
        if (unprocessedFiles.length === 0) {
            return NextResponse.json({ message: "No new files to process." });
        }
  
 
        // 6️⃣ Process each file
        for (const file of unprocessedFiles) {
            console.log(`📄 Processing: ${file.filename}`);
            const docs = await loadFromBlob({
                url: file.blobUrl,
                pathname: file.filename,
                contentType: file.mimeType,
            }, userId,meetingId);
            console.log('loaded docs - >', docs)
            // 7️⃣ Add chunked docs to vector store
            await vectorStore.addDocuments(docs);

            // 8️⃣ Mark as processed
            file.chunked = true;
            await file.save();
        }

        await client.close();

        return NextResponse.json({
            message: `Processed ${unprocessedFiles.length} new file(s).`,
        });
    } catch (err) {
        console.error("❌ Error processing files:", err);
        return NextResponse.json(
            { error: err.message || "Internal Server Error" },
            { status: 500 }
        );
    }
}
