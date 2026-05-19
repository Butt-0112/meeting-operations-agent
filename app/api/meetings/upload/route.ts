import { NextRequest, NextResponse } from "next/server";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const userId = formData.get("userId") as string;
    const file = formData.get("file") as File;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    let transcript = "";
    const contentType = file.type;

    if (contentType.includes("pdf")) {
      const loader: any = new PDFLoader(file);
      const docs = await loader.load();
      transcript = docs.map((d) => d.pageContent).join("\n");
    } else if (contentType.includes("docx")) {
      const loader: any = new DocxLoader(file);
      const docs = await loader.load();
      transcript = docs.map((d) => d.pageContent).join("\n");
    } else {
      return NextResponse.json(
        { error: `Unsupported file type: ${contentType}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      transcript,
      filename: file.name,
      size: file.size,
    });
  } catch (error: any) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process file" },
      { status: 500 }
    );
  }
}
