import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";
import { Document } from "@langchain/core/documents";
import { extractOrganizationalKnowledge } from "@/app/ai/orgKnowledgeAgent";
import { OrganizationalKnowledge } from "@/models/OrganizationalKnowledge";
import { connectToDatabase } from "@/lib/mongo";
import fs from "fs";
import path from "path";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

async function loadDocumentFromBuffer(
  buffer: Buffer,
  filename: string
): Promise<Document[]> {
  const tempDir = path.join(process.cwd(), "tmp");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const tempFilePath = path.join(tempDir, filename);
  fs.writeFileSync(tempFilePath, buffer);

  let documents: Document[] = [];

  try {
    if (filename.endsWith(".pdf")) {
      const pdfLoader = new PDFLoader(tempFilePath);
      documents = await pdfLoader.load();
    } else if (filename.endsWith(".docx")) {
      const docxLoader = new DocxLoader(tempFilePath);
      documents = await docxLoader.load();
    } else {
      throw new Error(`Unsupported file type: ${filename}`);
    }

    // Add metadata about source
    documents.forEach((doc) => {
      doc.metadata.source = filename;
    });

    return documents;
  } finally {
    // Clean up temp file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    // Load documents from all files
    const allDocuments: Document[] = [];
    for (const file of files) {
      const buffer = await file.arrayBuffer();
      const docs = await loadDocumentFromBuffer(
        Buffer.from(buffer),
        file.name
      );
      allDocuments.push(...docs);
    }

    if (allDocuments.length === 0) {
      return NextResponse.json(
        { error: "No content could be extracted from the files" },
        { status: 400 }
      );
    }

    // Extract organizational knowledge using LLM with schema
    console.log(
      `Extracting organizational knowledge from ${allDocuments.length} documents...`
    );
    const extractedKnowledge = await extractOrganizationalKnowledge(allDocuments);

    if (!extractedKnowledge) {
      return NextResponse.json(
        { error: "Failed to extract organizational knowledge" },
        { status: 500 }
      );
    }

    // Save to database (update if exists, create if not)
    const savedKnowledge = await OrganizationalKnowledge.findOneAndUpdate(
      { userId },
      {
        ...extractedKnowledge,
        userId,
      },
      { upsert: true, new: true }
    );

    console.log(`✓ Organizational knowledge saved for user ${userId}`);

    return NextResponse.json(
      {
        message: "Organizational knowledge extracted and saved successfully",
        data: savedKnowledge,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
