import * as z from 'zod'
export const RetrievalPlanSchema = z.object({
  intent: z
    .string()
    .describe("Primary objective of retrieval in one precise sentence"),

  informationNeeds: z
    .array(
      z.string().describe(
        "Atomic information requirement needed to fulfill the intent"
      )
    )
    .min(1),

  searchQueries: z
    .array(
      z.string().describe(
        "Optimized semantic search query designed for vector retrieval"
      )
    )
    .min(1),
 

  topK: z
    .number()
    .int()
    .min(1)
    .max(10)
    .describe(
      "Number of documents to retrieve. Use higher values for ambiguous or multi-topic meetings."
    ),
});
 

export const StructuredContextSchema = z.object({

  entities: z.array(
    z.object({
      name: z.string().describe(
        "Name of the entity mentioned in the retrieved chunks. This could be a person, team, project, organization, or system."
      ),

      type: z.enum([
        "person",
        "team",
        "project",
        "organization",
        "system",
        "document"
      ]).describe(
        "Category of the entity. Choose the closest match based only on information found in the retrieved chunks."
      ),

      description: z.string().describe(
        "Short factual description of the entity and its role or significance within the organization or meeting context."
      )

    }).describe(
      "An organizational entity extracted from the retrieved knowledge such as a participant, department, project, or external organization."
    )
  ).describe(
    "List of relevant entities identified from retrieved documents that may help interpret the meeting transcript."
  ),

  policies: z.array(
    z.object({

      policy: z.string().describe(
        "A rule, guideline, requirement, or operational policy explicitly stated or implied in the retrieved chunks."
      ),

      appliesTo: z.string().optional().describe(
        "The team, department, role, or process that the policy applies to, if this can be inferred from the retrieved information."
      ),

      source: z.string().optional().describe(
        "Document or source where this policy originated if identifiable from the retrieved chunks."
      )

    }).describe(
      "A policy or operational rule derived from the retrieved documents."
    )
  ).describe(
    "Organizational rules or compliance requirements that may influence meeting decisions."
  ),

  definitions: z.array(
    z.object({

      term: z.string().describe(
        "Important domain-specific term appearing in the retrieved chunks."
      ),

      meaning: z.string().describe(
        "Clear explanation of what the term means within the organizational or operational context."
      )

    }).describe(
      "A domain definition extracted from the retrieved information."
    )
  ).describe(
    "Key terms and definitions needed for correctly understanding organizational processes or terminology."
  ),

  keyInsights: z.array(
    z.string().describe(
      "A concise contextual insight derived from the retrieved information that could influence how the meeting should be interpreted."
    )
  ).describe(
    "High-value contextual insights extracted from the retrieved chunks that help explain organizational constraints, goals, or operational context."
  ),

  summaries: z.array(
    z.string().describe(
      "Short contextual summaries describing relevant organizational knowledge found in the retrieved chunks."
    )
  ).describe(
    "Brief summaries that synthesize important context from the retrieved knowledge."
  ),

  sources: z.array(
    z.object({

      source: z.string().describe(
        "Name of the document, file, or origin of the retrieved information."
      ),

      section: z.string().optional().describe(
        "Section, heading, or logical segment of the document where the information was retrieved from."
      ),

      relevance: z.number()
        .min(0)
        .max(1)
        .optional()
        .describe(
          "Estimated relevance score between 0 and 1 indicating how useful this source is for understanding the meeting."
        )

    }).describe(
      "Metadata describing a document or source used during retrieval."
    )
  ).describe(
    "Traceable sources of the retrieved information so the agent can reference where the context came from."
  )

}).describe(
  "Structured organizational context extracted from retrieved knowledge that will help interpret the meeting transcript."
);

export const confidenceEvaluationSchema = z.object({
  confidenceScore: z.number().min(0).max(1).describe(
    "A confidence score between 0 and 1 indicating how likely it is that the agent's interpretation of the meeting is correct based on the retrieved context."
  ),
  ambiguities: z.array(z.string()).describe(
    "List of ambiguities or uncertainties found in the retrieved context that may affect the interpretation."
  ),
  requiresHuman: z.boolean().describe(
    "Indicates whether human review is required to resolve ambiguities or uncertainties in the retrieved context."
  )
})
export const meetingUnderstandingSchema = z.object({

  enrichedTranscript: z.array(
    z.object({
      speaker: z.string().describe("Name of the speaker"),
      role: z.string().describe("Role of the speaker resolved from organization data"),
      statement: z.string().describe("Cleaned and concise version of the statement"),
      
      intent: z.string().describe(
        "Intent behind the statement (e.g., proposing, questioning, committing, highlighting risk)"
      ),

      topics: z.array(
        z.string().describe("Topics discussed in this statement")
      ).describe("List of relevant discussion topics"),

      referencedEntities: z.array(
        z.string().describe("Entities mentioned such as projects, systems, policies")
      ).describe("Entities detected in the statement"),

      contextLinks: z.array(
        z.string().describe(
          "Relevant insights from organizationalContext that support or explain this statement"
        )
      ).describe("Links to retrieved contextual knowledge"),

      policyImplications: z.array(
        z.string().describe(
          "Policies from organizationData that are triggered or relevant"
        )
      ).describe("Policies that apply to this statement"),

      importance: z.number().min(0).max(1).describe(
        "Importance score of the statement in the meeting context"
      )

    })
  ).describe("Structured breakdown of the transcript"),

  detectedTopics: z.array(
    z.string().describe("High-level topics discussed in the meeting")
  ).describe("Overall meeting topics"),

  keyMoments: z.array(
    z.object({
      type: z.enum(["decision", "action", "risk", "discussion"]).describe(
        "Type of key moment"
      ),
      summary: z.string().describe("Short description of the moment"),
      speaker: z.string().describe("Who initiated it")
    })
  ).describe("Important moments that hint at decisions, actions, or risks"),

  overallContextAlignment: z.number().min(0).max(1).describe(
    "How well the meeting aligns with the retrieved context (higher = strong grounding)"
  )

});

export const extractInformationSchema = z.object({
  decisions: z.array(
    z.object({
      decision: z.string().describe("The decision that was made."),
      decidedBy: z.string().optional().describe("Person or group that made the decision."),
      rationale: z.string().optional().describe("Reasoning or justification behind the decision."),
    }).describe("A decision made during the meeting.")
  ).describe(
    "List of decisions that were made during the meeting with context about who made them and why."
  ),
  actionItems: z.array(
    z.object({
      task: z.string().describe("Clear description of the action item or task."),
      owner: z.string().optional().describe("Person responsible for completing the task."),
      deadline: z.string().optional().describe("Deadline for the task in ISO 8601 format."),
      evidence: z.string().optional().describe("Reference to the part of the transcript that mentions this action item."),
    }).describe("An action item assigned during the meeting.")
  ).describe(
    "List of action items with assignments and deadlines."
  ),
  risks: z.array(
    z.object({
      description: z.string().describe("Description of the identified risk."),
      severity: z.enum(["high", "medium", "low"]).optional().describe("Severity level of the risk."),
      mitigation: z.string().optional().describe("Suggested mitigation or prevention strategy."),
    }).describe("A risk or concern identified during the meeting.")
  ).describe(
    "List of risks or concerns identified during the meeting with severity and mitigation strategies."
  ),
}).describe(
  "Structured extraction of key information from a meeting including decisions, action items, and risks."
);

export const finalReportSchema = z.object({
  executiveSummary: z.string().describe(
    "A comprehensive 2-3 sentence summary of the meeting, its key outcomes, and significance."
  ),
  emailDraft: z.string().describe(
    "A professional email draft summarizing the meeting outcomes and next steps to be sent to participants."
  ),
}).describe(
  "Comprehensive final meeting report with executive summary and email draft for participants."
);

export const meetingExtractorSchema = z.object({
  decisions: z.array(z.string()).describe(
    "List of decisions that were made during the meeting as extracted from the transcript."
  ),
  actionItems: z.array(
    z.object({
        task: z.string().describe("Description of the action item or task."),
        owner: z.string().optional().describe("Person responsible for the task."),
        deadline: z.string().optional().describe("Deadline for the task in ISO format."),
    })
  ),
  risks: z.array(z.string()).describe("List of risks identified during the meeting."),
})

export const organizationalContextSchema = z.object({
  companyProfile: z.object({
    name: z.string().optional().describe("Name of the organization or company."),
    industry: z.string().optional().describe("Industry or sector in which the organization operates."),
    product: z.string().optional().describe("Primary product or service offered by the organization."),
  }).optional().describe(
    "High-level information about the organization extracted from retrieved documents."
  ),

  participantRoles: z.record(
    z.string().describe("Participant name"),
    z.string().describe("Role or title of the participant")
  ).optional().describe(
    "Mapping of participant names to their organizational roles and titles."
  ),

  domainGlossary: z.array(
    z.object({
      term: z.string().describe("Domain-specific term or acronym."),
      meaning: z.string().describe("Definition or explanation of the term as used in the organization."),
    })
  ).optional().describe(
    "Domain-specific terminology and definitions relevant to the organization and meeting context."
  ),

  policies: z.array(
    z.object({
      policy: z.string().describe("The rule, guideline, or operational procedure."),
      appliesTo: z.string().optional().describe("Team, department, or role that this policy applies to."),
      source: z.string().optional().describe("Document or reference where this policy is documented."),
    })
  ).optional().describe(
    "Organizational policies, rules, and operational guidelines that may influence meeting decisions."
  ),

  keyInsights: z.array(
    z.string().describe("A contextual insight that helps interpret the meeting or organizational operations.")
  ).optional().describe(
    "High-value insights from organizational knowledge that provide context for the meeting."
  ),

  sources: z.array(
    z.object({
      source: z.string().describe("Name of the document or reference source."),
      section: z.string().optional().describe("Specific section or chapter of the source document."),
      relevance: z.number().min(0).max(1).optional().describe("Confidence score (0-1) for source relevance."),
    })
  ).optional().describe(
    "Traceable sources of the organizational context extracted from retrieved documents."
  ),

  inferredMeetingType: z.string().optional().describe(
    "Inferred type or category of meeting (e.g., 'strategic planning', 'status update', 'incident response') based on context."
  ),

  humanFeedback: z.object({
    resolvedItems: z.array(
      z.object({
        item: z.string().describe("The original item or ambiguity that was clarified."),
        resolution: z.string().describe("Human-provided clarification or correction."),
        category: z.string().optional().describe("Category of the resolved item (e.g., 'entity', 'policy', 'definition')."),
      })
    ).optional().describe(
      "Ambiguities or unclear items that were clarified by human review."
    ),
    notes: z.string().optional().describe(
      "General notes or additional context provided by human reviewer."
    ),
  }).optional().describe(
    "Human feedback that was provided to resolve ambiguities or enhance the extracted organizational context."
  ),

  confidenceScore: z.number().min(0).max(1).optional().describe(
    "Overall confidence score (0-1) in the accuracy of the extracted organizational context."
  ),

  ambiguities: z.array(
    z.string().describe("An unresolved ambiguity or uncertainty in the extracted context.")
  ).optional().describe(
    "List of remaining ambiguities or uncertainties after context extraction and validation."
  ),

}).describe(
  "Comprehensive organizational context extracted from retrieved knowledge, enhanced with human feedback if needed. Used to interpret meeting transcripts and provide organizational background."
);

export const OrgKnowledgeSchema = z.object({
  companyName: z.string().optional().describe(
    "Name of the organization or company"
  ),

  participants: z.array(
    z.object({
      name: z.string().describe("Employee or team member name"),
      role: z.string().describe("Official role or job title"),
      email:z.email().describe("Email of the participant")
    })
  ).describe(
    "List of organizational members with their roles and titles"
  ),

  policies: z.array(
    z.object({
      title: z.string().describe("Name of the policy"),
      description: z.string().describe("Explanation of the policy"),
    })
  ).describe(
    "Organizational policies, procedures, and rules"
  ),

  projects: z.array(
    z.object({
      name: z.string().describe("Project name"),
      description: z.string().describe("Short description of the project"),
    })
  ).describe(
    "Current or past organizational projects"
  ),

  definitions: z.array(
    z.object({
      term: z.string().describe("Domain specific term"),
      meaning: z.string().describe("Definition of the term"),
    })
  ).describe(
    "Domain-specific terminology and definitions used in the organization"
  ),
}).describe(
  "Extracted organizational knowledge from onboarding documents including company information, participants, policies, projects, and terms"
);


export const ContextFinalizerSchema = z.object({

  contextText: z.string().describe(
    "A concise, high-signal summary of ONLY the relevant organizational or technical context that directly helps understand the meeting transcript. Avoid generic or unrelated information."
  ),

  keyInsights: z.array(
    z.string().describe(
      "Atomic insights derived from retrieved documents that are directly useful for reasoning about the meeting (e.g., constraints, requirements, rules, system behavior)."
    )
  ).describe("List of critical insights extracted from retrieved knowledge."),

  referencedEntities: z.array(
    z.string().describe(
      "Important entities mentioned in both transcript and retrieved documents such as project names, systems, policies, or technologies."
    )
  ).describe("Entities that connect retrieved knowledge with the meeting discussion."),

  sources: z.array(
    z.object({
      title: z.string().describe("Title or identifier of the source document"),
      relevanceScore: z.number().optional().describe(
        "Optional relevance score indicating how strongly this source relates to the meeting"
      )
    })
  ).describe("List of sources used to construct the context."),

  confidence: z.number().min(0).max(1).describe(
    "Confidence score between 0 and 1 indicating how relevant and reliable the constructed context is for the given meeting transcript."
  )

});