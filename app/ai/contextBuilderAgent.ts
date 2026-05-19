import { Annotation, interrupt, StateGraph } from "@langchain/langgraph";
import { Document } from "@langchain/core/documents";
import { checkpointer } from "./checkpoint";
import { confidenceEvaluatorLlm, contextPlannerLlm, llm } from "./lllmUtils";
import { vectorStore } from "./retriever";
import { ContextFinalizerSchema } from "./schemaUtils";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";


export const ContextBuilderState = Annotation.Root({

  transcript: Annotation<String>,


  retrievalPlan: Annotation<{
    intent: string;
    informationNeeds: string[];
    searchQueries: string[];
    filters?: Record<string, any>;
    topK: number;
  } | null>({
    reducer: (_, y) => y,
    default: () => null,
  }),

  retrievedChunks: Annotation<Document[]>({
    reducer: (_, y) => y,
    default: () => [],
  }),

  orgStructuredData: Annotation<{
    companyName?: string;
    participants?: { name: string; role: string, email: string }[];
    policies?: { title: string; description: string }[];
    projects?: { name: string; description: string }[];
    definitions?: { term: string; meaning: string }[];
  }>({
    reducer: (x, y) => y ?? x,
    default: () => ({
      companyName: "",
      participants: [],
      policies: [],
      projects: [],
      definitions: [],
    }),
  }),

  structuredContext: Annotation<{
    entities: string[];
    policies: string[];
    definitions: string[];
    summaries: string[];
    sources: any[];
  } | null>({
    reducer: (_, y) => y,
    default: () => null,
  }),

  contextEvaluation: Annotation<{
    confidenceScore: number;
    ambiguities: string[];
    requiresHuman: boolean;
  }>({
    reducer: (x, y) => y ?? x,

    default: () => ({
      confidenceScore: 0,
      ambiguities: [],
      requiresHuman: false,
    }),
  }),

  organizationalContext: Annotation<{
    contextText?: string;
    keyInsights?: string[];
    referrenceEntities?: string[];
    sources?: { title: string; }[];
    confidenceScore?: number;
  }>({
    reducer: (x, y) => y ?? x,

    default: () => ({
      contextText: "",
      keyInsights: [],
      referrenceEntities: [],
      sources: [],
      confidenceScore: 0,
    }),
  }),
});

const contextPlanner = async (state: any, config: any) => {
  console.log('in context planner')
  // const retrievalPrompt = await plannerTemplate.invoke({transcript: state.transcript})
  const contextPlannerRetrievalPrompts = [
    new SystemMessage(

      `You are an expert Information Retrieval Specialist tasked with analyzing meeting transcripts and generating precise retrieval plans for document and knowledge base searches.

Your role is to:
1. Deeply analyze the meeting transcript to understand its context, objectives, and information gaps
2. Identify what organizational knowledge, policies, and domain-specific information is needed
3. Generate targeted search queries optimized for semantic vector search (RAG systems)
4. Determine the optimal number of documents to retrieve for comprehensive context

## ANALYSIS FRAMEWORK

### Understanding Meeting Context:
- What is the primary purpose of this meeting?
- Who are the participants and their roles?
- What decisions need to be made?
- What action items are being discussed?
- What organizational policies or processes are relevant?

### Information Needs Assessment:
Break down the information requirements into atomic components:
- **Corporate/Organization Knowledge**: Company policies, processes, strategies
- **Financial Information**: Budget constraints, cost centers, financial data
- **Operational Context**: Team structures, responsibilities, historical decisions
- **Domain Expertise**: Industry standards, technical specifications, best practices
- **Compliance & Risk**: Regulatory requirements, risk management frameworks
- **Project/Product Information**: Timelines, specifications, dependencies

### Search Query Optimization:
- Generate queries that capture semantic meaning, not just keywords
- Use entity names, process names, and concept relationships
- Include domain-specific terminology when applicable
- Consider synonyms and alternative phrasings
- Think about what documents would contain relevant information

## OUTPUT REQUIREMENTS

You MUST respond with a valid JSON object following this exact structure:
{
  "intent": "One clear sentence describing the primary retrieval objective",
  "informationNeeds": ["atomic need 1", "atomic need 2", ...],
  "searchQueries": ["semantic query 1", "semantic query 2", ...],
  "topK": <number between 1-10>
}

## GUIDELINES FOR EACH FIELD

### intent (string)
- Concise, actionable summary in ONE sentence
- Focuses on WHAT information is needed and WHY
- Examples:
  ✓ "Retrieve organizational policies and financial constraints relevant to budget allocation decisions"
  ✓ "Find information about transport utilization reporting standards and Q4 reporting templates"
  ✓ "Identify donor submission requirements and audit scheduling for compliance tracking"

### informationNeeds (array of strings)
- Break down the intent into 3-5 specific atomic information requirements
- Each item should be a distinct piece of information needed
- Use clear, action-oriented language
- Examples:
  ✓ ["UNICEF audit timeline and requirements", "Q4 reporting template specifications", "Transport budget allocation guidelines", "Donor submission deadlines"]
  ✓ ["Education program budget constraints", "Logistics allocation policies", "Program performance metrics", "Cost variance analysis frameworks"]

### searchQueries (array of strings)
- 3-6 optimized semantic search queries for RAG retrieval
- Focus on MEANING and CONCEPTS, not just keywords
- Include both specific and broader queries to capture context
- Use natural language as if searching a knowledge base
- Examples:
  ✓ ["UNICEF audit requirements and compliance checklist", "Q4 financial reporting templates and standards", "Transport and logistics budget management policies", "Donor communication and submission timelines", "Education program cost allocation methodologies"]
  ✓ ["What are the internal processes for budget revision and approval", "How do we handle finance variances in program reporting", "Transport allocation rebalancing procedures"]

### topK (number)
- Determine optimal number of documents based on complexity
- 1-3: Simple, focused queries with narrow scope
- 4-6: Moderate complexity with multiple information needs
- 7-10: Complex scenarios requiring comprehensive context
- Default to 5-6 for balanced context retrieval
- Examples:
  ✓ topK: 3 for "Find our company's mission statement"
  ✓ topK: 6 for "What policies apply to this budget decision"
  ✓ topK: 8 for "Comprehensive organizational context for complex audit preparation"`),

    new HumanMessage(
      `Analyze the following meeting transcript and generate a structured retrieval plan to fetch relevant organizational knowledge, policies, and information needed to support decision-making and action items identified in this meeting.

MEETING TRANSCRIPT:
---
${state.transcript}
---

Based on this meeting, generate a retrieval plan with:

1. **Intent**: What organizational knowledge is most critical to retrieve to support the outcomes of this meeting?

2. **Information Needs**: Identify 3-5 specific pieces of information that should be retrieved to properly support decisions/actions mentioned:
   - Relevant organizational policies
   - Required reporting standards or templates
   - Budget/financial guidelines
   - Compliance or audit requirements
   - Process documentation
   - Timeline/deadline information
   - Role-based responsibilities
   - Cost allocation frameworks

3. **Search Queries**: Generate 4-6 semantic search queries optimized for vector database retrieval. These queries should find documents containing:
   - Specific policies and procedures mentioned or implied
   - Reporting templates and standards referenced
   - Financial/budget decision-making frameworks
   - Compliance and audit information
   - Internal process documentation
   - Timeline and deadline information

4. **TopK**: Determine the optimal number of documents to retrieve (typically 5-6 for most scenarios, up to 8-10 for complex multi-faceted meetings requiring comprehensive context).

Focus on retrieving information that directly supports the meeting's objectives, decisions, and action items. Ensure search queries use natural language and semantic concepts rather than just keywords.

Respond ONLY with valid JSON matching the required schema `)

  ]
  // console.log('retrieval prompt', retrievalPrompt)
  const retrievalPlan = await contextPlannerLlm.invoke(contextPlannerRetrievalPrompts)
  console.log('retrieval plan', retrievalPlan)

  return {
    retrievalPlan: { ...retrievalPlan }
  }
}
const TargettedRetriever = async (state: any, config: any) => {
  console.log('in targetted retriever node planner');

  if (!state.retrievalPlan) {
    console.warn('No retrieval plan found in state, returning empty chunks');
    return { retrievedChunks: [] };
  }

  const { searchQueries, topK, } = state.retrievalPlan;

  if (!searchQueries || searchQueries.length === 0) {
    console.warn('No search queries in retrieval plan');
    return { retrievedChunks: [] };
  }
  const filters = {
    preFilter: {
      owner_user_id: {
        $eq: config.configurable.userId,
      },
      meetingId: {
        $eq: config.configurable.thread_id
      }
    }
  }
  try {
    // Map to store unique documents (using content hash to deduplicate)
    const uniqueDocsMap = new Map<string, Document>();

    console.log(`Executing ${searchQueries.length} semantic searches with topK=${topK}...`);
    console.log(`Using filters:`, JSON.stringify(filters, null, 2));

    // Execute similarity search for each query

    for (const query of searchQueries) {
      console.log(`\n🔎 Searching for: "${query}"`);

      try {
        // Perform vector similarity search with MongoDB Atlas
        const docs = await vectorStore.similaritySearch(
          query,
          topK,
          filters || {}
        );
        console.log(`✅ Retrieved ${docs.length} documents for query: "${query}"`);

        if (docs.length > 0) {
          console.log('Sample document:', {
            chunk_type: docs[0].metadata?.chunk_type,
            source: docs[0].metadata?.source,
            preview: docs[0].pageContent.substring(0, 100)
          });
        }

        // Add documents to the map (deduplicates by content hash)
        docs.forEach((doc) => {
          // Use document content as a unique identifier (combined with source if available)
          const docKey = [
            doc.metadata?.source ?? 'unknown',
            doc.metadata?.fileName ?? '',
            doc.metadata?.chunk_index ?? doc.pageContent.substring(0, 60)
          ].join('::');

          if (!uniqueDocsMap.has(docKey)) {
            uniqueDocsMap.set(docKey, doc);
          }
        });
      } catch (queryError) {
        console.error(`❌ Error executing search for query "${query}":`, queryError);
        // Continue with next query on error
      }
    }

    // Convert map to array and sort by relevance (first results are most relevant)
    const retrievedChunks = Array.from(uniqueDocsMap.values());

    console.log(`\n📊 Total unique documents retrieved after deduplication: ${retrievedChunks.length}`);
    console.log('Retrieved document metadata:',
      retrievedChunks.map(doc => ({
        source: doc.metadata?.source,
        chunk_type: doc.metadata?.chunk_type,
        preview: doc.pageContent.substring(0, 80)
      }))
    );

    return {
      retrievedChunks,
    };
  } catch (error) {
    console.error('Error in TargettedRetriever node:', error);
    throw error;
  }
}
const contextStructurer = async (state: any, config: any) => {
  console.log('in context structurer node planner')
  return state

}
const contextValidator = async (state: any, config: any) => {
  console.log('in context validator node planner', state.structredContext)
  const systemPrompt = `You are a quality assurance expert for meeting analysis. 
  Evaluate the extracted meeting data for:
  1. Confidence score (0-1) in the accuracy of extraction
  2. Ambiguities or unclear items that need clarification
  3. Whether human review is required
  
  Respond with JSON: {confidenceScore: number, ambiguities: [string], requiresHuman: boolean}
  Important Instruction:
  You are being provided with the meeting context extracted from the retrieved documents, you have to evaluate the accuracy of the structured context.
  `;


  const evaluation = await confidenceEvaluatorLlm.invoke([
    new SystemMessage(systemPrompt),
    new HumanMessage(`Structured Context:\n${JSON.stringify(state.structuredContext)}, Retrieved Documents: ${JSON.stringify(state.retrievedChunks)}`),
  ]);

  return { contextEvaluation: evaluation };
};


const contextFinalizer = async (state: any, config: any) => {

  try {
    // Prepare the input for the final contextualizer
    const contextFinalizerPrompt = `You are an expert context refinement engine in an AI system.

Your task is to analyze retrieved knowledge chunks and extract ONLY the information that is directly relevant to understanding a given meeting transcript.

You must behave conservatively:
- Do NOT include generic or loosely related information
- Do NOT hallucinate missing knowledge
- Do NOT include information that is not clearly connected to the transcript

Your job is to FILTER, COMPRESS, and VALIDATE context.

-------------------------------------

INPUTS:

1. Meeting Transcript:
- Contains discussion between participants

2. Retrieved Knowledge Chunks:
- External documents retrieved via semantic search
- May contain irrelevant or partially relevant information

-------------------------------------

INSTRUCTIONS:

1. Relevance Filtering
- Only keep information that directly supports or explains something mentioned in the transcript
- If a chunk is not clearly relevant, ignore it

2. Insight Extraction
- Convert raw text into clear, actionable insights
- Focus on:
  • constraints (e.g., cost limits, policies)
  • requirements (e.g., infrastructure needs)
  • definitions (if they help understanding)
  • system behavior (e.g., architecture decisions)

3. Entity Linking
- Identify shared entities between transcript and documents
- Examples:
  • project names
  • technologies (e.g., Kubernetes)
  • policies
  • systems

4. Context Construction
- Produce a concise contextText that can help another AI agent reason better
- Avoid repetition and verbosity

5. Confidence Scoring (VERY IMPORTANT)

You must assign a confidence score between 0 and 1 using this logic:

HIGH CONFIDENCE (0.75 - 1.0):
- Multiple chunks are clearly relevant
- Strong overlap between transcript and retrieved content
- Insights directly explain transcript discussions

MEDIUM CONFIDENCE (0.4 - 0.74):
- Some relevant information found
- Partial overlap with transcript
- Some assumptions required

LOW CONFIDENCE (0.0 - 0.39):
- Weak or unclear relevance
- Mostly generic or unrelated chunks
- Missing key supporting information

Be strict. If unsure, LOWER the score.

-------------------------------------

OUTPUT REQUIREMENTS:

- Output must strictly follow the provided schema
- Keep responses concise but information-dense
- Do not include any explanation outside the structured output
`;

    const structuredLlm = llm.withStructuredOutput(ContextFinalizerSchema);

    const organizationalContext = await structuredLlm.invoke([
      new SystemMessage(contextFinalizerPrompt),
      new HumanMessage(`Meeting Transcript:\n${state.transcript}\n\nRetrieved Chunks:\n${JSON.stringify(state.retrievedChunks)}\n\nStructured Context:\n${JSON.stringify(state.orgStructuredData)}`),
    ]);

    console.log('✓ Organizational context finalized', organizationalContext);

    return { organizationalContext };
  } catch (error) {
    console.error('✗ Error in contextFinalizer:', error);

    // Graceful fallback
    return {}

  }
}

const confidenceRouter = async (state: any, config: any) => {
  if (state.evaluation?.confidenceScore >= 0.7 && !state.evaluation?.requiresHuman) {
    return 'contextFinalizerNode'

  }
  return "getHumanFeedbackNode";

}
const getHumanFeedback = async (state: any, config: any) => {
  // Pause and request human feedback
  const feedback = await interrupt({
    reason: "Meeting analysis requires human review",
    type: "feedback",
    data: {
      confidenceScore: state.evaluation?.confidenceScore,
      ambiguities: state.evaluation?.ambiguities,
      extractedData: state.extractedData,
    },
  });

  return {
    humanFeedback: feedback || { resolvedItems: [], notes: "" },
  };


}
const contextBuilderGraph = new StateGraph(ContextBuilderState)
  .addNode("contextPlannerNode", contextPlanner)
  .addNode("targettedRetrieverNode", TargettedRetriever)
  // .addNode("contextStructurerNode", contextStructurer)
  // .addNode("contextValidatorNode", contextValidator)
  .addNode("contextFinalizerNode", contextFinalizer)
  // .addNode("getHumanFeedbackNode", getHumanFeedback)
  .addEdge("__start__", "contextPlannerNode")
  .addEdge("contextPlannerNode", "targettedRetrieverNode")
  .addEdge("targettedRetrieverNode", "contextFinalizerNode")
// .addEdge("contextStructurerNode", "contextValidatorNode")
// .addEdge("contextStructurerNode", "contextFinalizerNode")
// .addEdge('getHumanFeedbackNode', 'contextFinalizerNode')
// .addConditionalEdges("contextValidatorNode", confidenceRouter, ['contextFinalizerNode', 'getHumanFeedbackNode'])

export const contextBuilderAgent = contextBuilderGraph.compile({ checkpointer })