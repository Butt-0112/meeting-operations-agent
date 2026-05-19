export type UIEvent = {
  stepId: string;
  title: string;
  status: "pending" | "running" | "completed" | "error";
  message: string;
  progress?: number;
  preview?: any;
  metadata?: Record<string, any>;
};
type ComponentDescriptor = {
  component: 'Badge' | 'Card' | 'List' | 'Timeline' | 'Tag' | 'Chip';
  props: Record<string, any>;
};

export function getBaseEvent(nodeName: string): UIEvent {
  const map = {
    loadOrganizationalKnowledgeNode: {
      stepId: "org_context",
      title: "Understanding your organization",
      message: "Loading organizational knowledge...",
    },
    contextBuilder: {
      stepId: "context_analysis",
      title: "Analyzing background knowledge",
      message: "Retrieving relevant organizational context...",
    },
    meetingUnderstandingNode: {
      stepId: "meeting_analysis",
      title: "Understanding meeting discussion",
      message: "Analyzing conversation and identifying key topics...",
    },
    extractInformationNode: {
      stepId: "extraction",
      title: "Extracting key outcomes",
      message: "Identifying decisions, actions, and risks...",
    },
    generateReportNode: {
      stepId: "report_generation",
      title: "Preparing final report",
      message: "Compiling summary and outputs...",
    }
  };

  const base = map[nodeName];

  if (!base) {
    return {
      stepId: nodeName,
      title: "Processing",
      status: "running",
      message: "Processing step...",
    };
  }

  return {
    ...base,
    status: "running",
  };
}
const transformOrganizationalKnowledge = (base,payload)=>{
  const OUTPUT_NODE = 'orgStructuredData'
  let data;
  const keys = Object.keys(payload)

  if(keys.length ===1){ data = payload[keys[0]];}
  else {data  = payload[OUTPUT_NODE]}
    const participants = data.participants
    const policies  = data.policies
    const agentStepPreview = [

        {
            value: 'participants',
            trigger:`Found ${participants.length} participants in the meeting...`,
            preview: {
              component: 'list',
              items: participants.map(participant=> ({
                icon: 'person',
                label: participant.name,
                description: participant.role
              }) 
              )
            }

            
        },
        {
           value: 'policies',
           trigger:`Found ${policies.length} meeting policies...`,
           preview: {
              component:'grid',
              items: policies.map(policy=>  ({

                label: policy.title,
                description: policy.description
              }) )
            }
            
       }
    ]
   return {
    ...base,
    preview: agentStepPreview
   } 
}
const transformContextBuilder = (base,payload)=>{
 const OUTPUT_NODE = 'organizationalContext'
  let data;
  const keys = Object.keys(payload)

  if(keys.length ===1){ data = payload[keys[0]];}
  else {data  = payload[OUTPUT_NODE]}
  const {keyInsights, contextText, referencedEntities, sources} =data
  const agentStepsPreview =  [
    {
      value:'context',
      trigger: `Context for the meeting`,
      preview:{
        component:'quote',
        items: [{label: contextText}]
      }     
    },
    {
      value:'keyInsights',
      trigger: `${keyInsights.length} key insights found for the meeting...`,
      preview:{
        component:'tiles',
        items: keyInsights.map(keyInsight =>({
          label: keyInsight
        }))
      }     
    },
    {
      value:'reference',
      trigger: `References used in the meeting...`,
      preview:{
        component:'list',
        items: referencedEntities.map(entity =>({
          label: entity
        }))
      }     
    },
  ]
  return {
    ...base,
    preview:agentStepsPreview
  }
}
const transformMeetingUnderstanding = (base,payload)=>{
const data = payload[Object.keys(payload)[0]]
const detectedTopics = data.detectedTopics
const keyMoments  = data.keyMoments
const agentStepsPreview = [
  {
    value:'topics',
    trigger: `Found ${detectedTopics.length} meeting topics...`,
     preview: {
        component: 'list',
       
        items: detectedTopics.map(topic => ({
          
            label: topic,
            icon: 'topic'
          
        }))
 
      }  },
  {
    value:'moments',
    trigger: `Found ${keyMoments.length} key moments in the meeting...`,
    preview: {
      component:'grid',
 
      items: keyMoments.map(moment=> ({
  
          label:moment.summary,
          description: moment.speaker,
          badge: moment.type
  

      })),
    
 
    }
  },
]
return {
    ...base,
    preview: agentStepsPreview
   } 
}
const transformExtraction = (base,payload)=>{
const data = payload[Object.keys(payload)[0]]
const {decisions, actionItems, risks} = data
const agentStepsPreview = [
  {
    value: 'decisions',
    trigger: `${decisions.length} key decision(s) made during the meeting...`,
    preview: {
      component: 'tiles',
      items: decisions.map(decision => ({
        label: decision.decision,
        description: decision.rationale,
        badge: decision.decidedBy 
      }))
    }
  },
  {
    value: 'actions',
    trigger: `${actionItems.length} actions required by the participants...`,
    preview: {
      component: 'grid',
      items: actionItems.map(action=>({
        label: action.task,
        description: action.evidence,
        badge: action.owner
      }))
    }
  },
  {
    value: 'risks',
    trigger: `Determined ${risks.length} risks...`,
    preview: {
      component: 'tiles',
      items: risks.map(risk => ({
        label: risk.description,
        badge: risk.severity
      }))
    }
  },
]
return {
  ...base,
  preview: agentStepsPreview
}
}
const transformReport = (base,payload)=>{
  const data = payload[Object.keys(payload)[0]]
  const {executiveSummary,emailDraft} = data
  const agentStepsPreview = [
    {
      value:'summary',
      trigger:'Meeting Summary',
      preview:{
        component: 'paragraph',
        items: [{
          label: executiveSummary
        }]
      }
    },
    {
      value:'draft',
      trigger:'Email for the meeting participants',
      preview:{
        component: 'markdown',
        items: [{
           markdown: emailDraft
          
        }]
      }
    },
  ]
return {...base, preview: agentStepsPreview}
}
const fallbackTransformer  = (base, payload)=> {
 return {} as UIEvent
}
const nodeAdapters = {
    loadOrganizationalKnowledgeNode: transformOrganizationalKnowledge,
  contextBuilder: transformContextBuilder,
  meetingUnderstandingNode: transformMeetingUnderstanding,
  extractInformationNode: transformExtraction,
  generateReportNode: transformReport
};
// Object.values(v['loadorg'])
export function transformEvent(nodeName, payload): UIEvent {
  const base = getBaseEvent(nodeName);

  const adapter = nodeAdapters[nodeName];
  if (!adapter) return fallbackTransformer(base, payload);

  return adapter(base, payload);
}
