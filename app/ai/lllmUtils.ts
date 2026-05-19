import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { confidenceEvaluationSchema, RetrievalPlanSchema, StructuredContextSchema } from "./schemaUtils";


export const llm: any = new ChatGoogleGenerativeAI({
  // model: "gemini-2.5-pro",
  model: "gemini-2.5-flash-lite",
  temperature: 0.7,
});

export const contextPlannerLlm = llm.withStructuredOutput(RetrievalPlanSchema)
export const contextStructurerLlm = llm.withStructuredOutput(StructuredContextSchema)
export const confidenceEvaluatorLlm = llm.withStructuredOutput(confidenceEvaluationSchema)