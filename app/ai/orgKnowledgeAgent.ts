import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { OrgKnowledgeSchema } from "./schemaUtils";
import { Document } from "@langchain/core/documents";

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.3,
});

export async function extractOrganizationalKnowledge(
  documents: Document[]
): Promise<ReturnType<typeof OrgKnowledgeSchema.parse> | null> {
  if (!documents || documents.length === 0) {
    console.warn("No documents provided for organizational knowledge extraction");
    return null;
  }

  try {
    // Prepare document content
    const documentsContent = documents
      .map(
        (doc, idx) => `
        Document ${idx + 1}: ${doc.metadata?.source || "Unknown Source"}
        ---
        ${doc.pageContent}
        ---
        `
      )
      .join("\n");

    const systemPrompt = 
    `You are an expert at extracting organizational knowledge from documents.
    Your task is to extract structured organizational information from the provided documents.

    EXTRACTION RULES:
    1. COMPANY NAME: Extract the organization/company name if mentioned
    2. PARTICIPANTS: Extract employee names and their official roles/titles
    3. POLICIES: Extract organizational policies, procedures, and guidelines
    4. PROJECTS: Extract project names and descriptions
    5. DEFINITIONS: Extract domain-specific terms and their definitions used in the organization

    IMPORTANT INSTRUCTIONS:
    - Only extract information that is EXPLICITLY stated in the documents
    - Do NOT invent or assume any information
    - For empty categories, return empty arrays
    - Be precise and factual in descriptions
    - If uncertain about information, omit it rather than guessing

    Respond with valid JSON that matches the required schema.`;

    const structuredLlm = llm.withStructuredOutput(OrgKnowledgeSchema);

    const result = await structuredLlm.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(
        `Extract organizational knowledge from these documents:

        ${documentsContent}

        Return the extracted organizational knowledge as JSON.`),
    ]);

    console.log("✓ Successfully extracted organizational knowledge");
    return result;
  } catch (error) {
    console.error("✗ Error extracting organizational knowledge:", error);
    throw error;
  }
}
