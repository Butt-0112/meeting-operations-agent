import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StateGraph, Annotation, interrupt } from '@langchain/langgraph'
import {  HumanMessage, SystemMessage } from 'langchain'
import { checkpointer } from "./checkpoint";
import { meetingUnderstandingSchema, extractInformationSchema, finalReportSchema } from "./schemaUtils";

 
import { contextBuilderAgent } from "./contextBuilderAgent";
import { confidenceEvaluatorLlm } from "./lllmUtils";
import { getOrganizationalKnowledge } from "@/lib/organizationalKnowledgeRetrieval";
import { sendMailToParticipants } from "./agent-helpers"; 
export const runtime = "nodejs"; // ✅ must be Node.js for  

 
export const llm: any = new ChatGoogleGenerativeAI({
    // model: "gemini-2.5-pro",
    model: "gemini-2.5-flash",
    temperature: 0.7,
});



/**
 * MEETING AGENT GLOBAL STATE
 */
export const MeetingAgentState = Annotation.Root({



    transcript: Annotation<String>,
    organizationId: Annotation<String>,
    userId: Annotation<String>,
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

    meetingMetadata: Annotation<{
        source?: "zoom" | "meet" | "upload";
        date?: string;
        title?: string;
    }>({
        reducer: (x, y) => y ?? x,
        default: () => ({}),
    }),



    meetingUnderstanding: Annotation<{

        enrichedTranscript?: {
            speaker?: string;
            role?: string;
            statement?: string;
            intent?: string;
            topics?: string[];
            referencedEntities?: string[];
            contextLinks?: string[];
            policyImplications?: string[];
            importance?: number;
        }[];
        detectedTopics?: string[];
        keyMoments?:
        {
            type: string;
            summary: string;
            speaker: string;
        }[];
    }>({
        reducer: (x, y) => y ?? x,
        default: () => ({}),
    }),


    extractedData: Annotation<{
        decisions: {
            decision: string;
            decidedBy?: string;
            rationale?: string;

        }[];
        actionItems: {
            task: string;
            owner?: string;
            deadline?: string;
            evidence: string;
        }[];
        risks: string[];
    }>({
        reducer: (x, y) => y ?? x,

        default: () => ({
            decisions: [],
            actionItems: [],
            risks: [],
        }),
    }),

    /* ------------------------------------------------ */

    evaluation: Annotation<{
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


    humanFeedback: Annotation<{
        resolvedItems?: {
            task: string;
            owner?: string;
            deadline?: string;
        }[];
        notes?: string;
    }>({
        reducer: (x, y) => y ?? x,

        default: () => ({
            resolvedItems: [],
            notes: "",
        }),
    }),

    finalReport: Annotation<{
        executiveSummary: string;
        keyTopics: string[];
        emailDraft: string;
        decisions: {
            decision: string;
            decidedBy?: string;
            rationale?: string;
        }[];
        actionItems: {
            task: string;
            owner?: string;
            deadline?: string;
            evidence: string;
        }[];
        risks: string[];
    }>({
        reducer: (x, y) => y ?? x,

        default: () => ({
            executiveSummary: "",
            keyTopics: [],
            emailDraft: "",
            decisions: [],
            actionItems: [],
            risks: [],
        }),
    }),


});



const meetingUnderstandingNode = async (state: any, config: any) => {
    const systemPrompt = `
    You are an advanced meeting understanding engine.

Your task is to convert a meeting transcript into structured, role-aware, and context-aware data that can be used for downstream reasoning such as extracting decisions, action items, and risks.

-------------------------------------

INPUTS:

1. Meeting Transcript
- Raw conversation between participants

2. Organization Data
- Contains participants, roles, policies, projects, and definitions
- This data is authoritative and must be used for grounding

3. Organizational Context (RAG Output)
- Contains relevant contextual insights extracted from documents
- This is supportive knowledge and should only be used when relevant

-------------------------------------

INSTRUCTIONS:

1. Speaker Resolution
- Map each speaker to their correct role using organization data
- If a role is not found, mark it as "Unknown"

2. Statement Structuring
- Break transcript into meaningful statements
- Clean and rewrite statements concisely without losing meaning

3. Intent Detection
For each statement, identify intent such as:
- proposing
- questioning
- committing to action
- highlighting risk
- giving information

4. Topic Detection
- Identify topics discussed in each statement
- Also produce a global list of meeting topics

5. Context Linking
- Link statements to relevant insights from organizational context
- Only link if there is a clear relationship
- Do NOT force connections

6. Policy Awareness
- Identify if any company policy applies to a statement
- Example:
  cost > $50k → Budget Approval Policy

7. Importance Scoring
- Assign importance score (0 to 1)
- High importance:
  decisions, commitments, risks
- Medium:
  relevant discussions
- Low:
  generic or informational

8. Key Moments Extraction
- Identify moments that likely represent:
  • decisions
  • action commitments
  • risks
- These will be used in downstream extraction

9. Context Alignment Score
- Measure how well the meeting discussion is supported by retrieved context
- High if multiple statements align with context insights

-------------------------------------

CONSTRAINTS:

- Do NOT hallucinate roles, policies, or facts
- Use organization data as ground truth
- Use context only when clearly relevant
- Be precise and structured
- Avoid verbosity

-------------------------------------

OUTPUT:

Return structured data strictly following the schema.
Do not include explanations outside the structured output.

    `;

    const structuredLlm = llm.withStructuredOutput(meetingUnderstandingSchema);

    const meetingUnderstanding = await structuredLlm.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(`Meeting Context:\n ${JSON.stringify(state.organizationalContext)}\n\n Organization Data:${JSON.stringify(state.orgStructuredData)} \n\n Meeting Transcript:\n${state.transcript}`),
    ]);

    return { meetingUnderstanding };
};

const loadOrganizationalKnowledgeNode = async (state: any, config: any) => {

    try {
        // Fetch saved organizational knowledge if userId is provided
        if (!config?.configurable?.userId) {
            console.log("No userId provided, skipping organizational knowledge load");
            return {};
        }

        console.log(`Loading organizational knowledge for user ${config?.configurable?.userId}`);
        const savedKnowledge = await getOrganizationalKnowledge(config?.configurable?.userId);

        if (!savedKnowledge) {
            console.log(`No saved organizational knowledge found for user ${config?.configurable?.userId}`);
            return {};
        }
        console.log('saved knowledge', savedKnowledge)

        console.log("✓ Organizational knowledge loaded successfully");

        return {

            orgStructuredData: {
                companyName: savedKnowledge.companyName,
                participants: state.orgStructuredData.participants,
                policies: savedKnowledge.policies,
                projects: savedKnowledge.projects,
                definitions: savedKnowledge.definitions,
            },
        };
    } catch (error) {
        console.error("Error loading organizational knowledge:", error);
        return {};
    }
};

const extractInformationNode = async (state: any, config: any) => {
    console.log('in extract information node')
    const systemPrompt = `You are an expert at extracting structured information from meeting transcripts.
Extract and organize:
1. DECISIONS: What decisions were made, who made them, and the rationale
2. ACTION ITEMS: What tasks need to be done, who owns them, when are they due
3. RISKS: What risks or concerns were identified`;

    const structuredLlm = llm.withStructuredOutput(extractInformationSchema);

    const extractedData = await structuredLlm.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(`Meeting Understanding:\n${JSON.stringify(state.meetingUnderstanding)}\n\nTranscript:\n${state.transcript}`),
    ]);

    return { extractedData };
};

const evaluateConfidenceNode = async (state: any, config: any) => {
    const systemPrompt = `You are a quality assurance expert for meeting analysis. 
Evaluate the extracted meeting data for:
1. Confidence score (0-1) in the accuracy of extraction
2. Ambiguities or unclear items that need clarification
3. Whether human review is required

Respond with JSON: {confidenceScore: number, ambiguities: [string], requiresHuman: boolean}`;

    const evaluation = await confidenceEvaluatorLlm.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(`Extracted Data:\n${JSON.stringify(state.extractedData)}\n\nMeeting Understanding:\n${JSON.stringify(state.meetingUnderstanding)}`),
    ]);

    return { evaluation };
};

const confidenceRouter = async (state: any, config: any) => {
    // Route to generateReport if confident, else get human feedback
    if (state.evaluation?.confidenceScore >= 0.7 && !state.evaluation?.requiresHuman) {
        return "generateReportNode";
    }
    return "getHumanFeedbackNode";
};

const getHumanFeedbackNode = async (state: any, config: any) => {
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
};

const generateReportNode = async (state: any, config: any) => {
    console.log('in generate report node')
    const systemPrompt = `You are an expert report writer. Generate a comprehensive meeting report with:
1. Executive Summary (2-3 sentences)
2. Key decisions
3. Email Draft to send to participants summarizing the meeting and next steps (IT MUST BE A RICHED MARKDOWN)`


    const structuredLlm = llm.withStructuredOutput(finalReportSchema);

    const finalReport = await structuredLlm.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(JSON.stringify({
            understanding: state.meetingUnderstanding,
            extracted: state.extractedData,
            transcript: state.transcript.slice(0, 2000), // Limit to first 2000 chars
        })),
    ]);
    const response = await interrupt({
        data:{
            emailDraft: finalReport.emailDraft
        },
        type: 'edit-submit'
    })
    if(response.emailDraft){

        
        const participants = []
        state.orgStructuredData.participants.map(id=> participants.push( id.email))
        console.log(participants)
        if(participants.length > 0){
            
            await sendMailToParticipants(response.emailDraft, participants)
            
        }
    }
    const finalReportMerged = {
        executiveSummary: finalReport.executiveSummary,
        emailDraft: response.emailDraft || finalReport.emailDraft,
        keyTopics: state.meetingUnderstanding?.detectedTopics || [],
        decisions: state.extractedData?.decisions || [],
        actionItems: state.extractedData?.actionItems || [],
        risks: state.extractedData?.risks || [],
    }

    console.log("✓ Final report generated", finalReportMerged);
    return { finalReport: finalReportMerged };
};




const workflow = new StateGraph(MeetingAgentState)

    .addNode("loadOrganizationalKnowledgeNode", loadOrganizationalKnowledgeNode)
    .addNode("contextBuilder", contextBuilderAgent)
    .addNode("meetingUnderstandingNode", meetingUnderstandingNode)
    .addNode("extractInformationNode", extractInformationNode)
    // .addNode("evaluateConfidenceNode", evaluateConfidenceNode)
    .addNode("generateReportNode", generateReportNode)
    // .addNode("getHumanFeedbackNode", getHumanFeedbackNode)

    // .addNode("tools_node", tools_node)
    .addEdge("__start__", "loadOrganizationalKnowledgeNode")
    .addEdge("loadOrganizationalKnowledgeNode", "contextBuilder")
    .addEdge("contextBuilder", "meetingUnderstandingNode")
    .addEdge("meetingUnderstandingNode", "extractInformationNode")
    // .addEdge("extractInformationNode", "evaluateConfidenceNode")
    .addEdge("extractInformationNode", "generateReportNode")
// .addEdge("getHumanFeedbackNode", "generateReportNode")
// .addEdge("evaluateConfidenceNode", "confidenceRouter")
// .addConditionalEdges("evaluateConfidenceNode", confidenceRouter, ['generateReportNode', 'getHumanFeedbackNode'])


export const meetingOperationAgent = workflow.compile({ checkpointer });
