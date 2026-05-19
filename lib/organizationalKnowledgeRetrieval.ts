"use server"

import { connectToDatabase } from "@/lib/mongo";
import { OrganizationalKnowledge } from "@/models/OrganizationalKnowledge";

export interface SavedOrganizationalKnowledge {
 
  companyName?: string;
  participants: Array<{ name: string; role: string }>;
  policies: Array<{ title: string; description: string }>;
  projects: Array<{ name: string; description: string }>;
  definitions: Array<{ term: string; meaning: string }>;
}

/**
 * Retrieve saved organizational knowledge for a user
 */
export async function getOrganizationalKnowledge(
  userId: string
): Promise<SavedOrganizationalKnowledge | null> {
  try {
    await connectToDatabase();

    const knowledge = await OrganizationalKnowledge.findOne({ userId });
    console.log(knowledge)
    if (!knowledge) {
      console.log(`No organizational knowledge found for user ${userId}`);
      return null;
    }

    return {
      companyName: knowledge.companyName,
      participants: knowledge.participants || [],
      policies: knowledge.policies || [],
      projects: knowledge.projects || [],
      definitions: knowledge.definitions || [],
    };
  } catch (error) {
    console.error(
      `Error retrieving organizational knowledge for user ${userId}:`,
      error
    );
    return null;
  }
}
export async function getOrganizationalParticipants(
  userId: string
) {
  try {
    await connectToDatabase();

    const knowledge = await OrganizationalKnowledge.findOne({ userId });
     if (!knowledge) {
      console.log(`No organizational knowledge found for user ${userId}`);
      return null;
    }

    return JSON.stringify(
      {
     companyName: knowledge.companyName,
      participants: knowledge.participants || [],
      policies: knowledge.policies || [],
      projects: knowledge.projects || [],
      definitions: knowledge.definitions || [],
      }   ) 
      
  } catch (error) {
    console.error(
      `Error retrieving organizational knowledge for user ${userId}:`,
      error
    );
    return null;
  }
}

/**
 * Update organizational knowledge for a user
 */
export async function updateOrganizationalKnowledge(
  userId: string,
  data: Partial<SavedOrganizationalKnowledge>
): Promise<any | null> {
  try {
    await connectToDatabase();

    const updated = await OrganizationalKnowledge.findOneAndUpdate(
      { userId },
      {
        companyName: data.companyName,
        participants: data.participants || [],
        policies: data.policies || [],
        projects: data.projects || [],
        definitions: data.definitions || [],
      },
      { new: true }
    ).lean<SavedOrganizationalKnowledge>();
    
    if (!updated) {
      console.log(`No organizational knowledge found for user ${userId}`);
      return null;
    }

    return JSON.stringify({
      companyName: updated.companyName,
      participants: updated.participants || [],
      policies: updated.policies || [],
      projects: updated.projects || [],
      definitions: updated.definitions || [],
    }) ;
  } catch (error) {
    console.error(
      `Error updating organizational knowledge for user ${userId}:`,
      error
    );
    return null;
  }
}

/**
 * Format organizational knowledge into a readable context string
 */
// export function formatOrgKnowledgeAsContext(
//   knowledge: SavedOrganizationalKnowledge
// ): string {
//   const sections: string[] = [];

//   if (knowledge.companyName) {
//     sections.push(`## Company: ${knowledge.companyName}`);
//   }

//   if (knowledge.participants && knowledge.participants.length > 0) {
//     sections.push("\n## Participants & Roles:");
//     knowledge.participants.forEach((p) => {
//       sections.push(`- ${p.name}: ${p.role}`);
//     });
//   }

//   if (knowledge.policies && knowledge.policies.length > 0) {
//     sections.push("\n## Organizational Policies:");
//     knowledge.policies.forEach((p) => {
//       sections.push(`- **${p.title}**: ${p.description}`);
//     });
//   }

//   if (knowledge.projects && knowledge.projects.length > 0) {
//     sections.push("\n## Projects:");
//     knowledge.projects.forEach((p) => {
//       sections.push(`- **${p.name}**: ${p.description}`);
//     });
//   }

//   if (knowledge.definitions && knowledge.definitions.length > 0) {
//     sections.push("\n## Definitions:");
//     knowledge.definitions.forEach((d) => {
//       sections.push(`- **${d.term}**: ${d.meaning}`);
//     });
//   }

//   return sections.join("\n");
// }
