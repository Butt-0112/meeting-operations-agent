import mongoose, { Schema, Document } from "mongoose";

export interface Participant {
  name: string;
  role: string;
  email: string;
}

export interface Policy {
  title: string;
  description: string;
}

export interface Project {
  name: string;
  description: string;
}

export interface Definition {
  term: string;
  meaning: string;
}

export interface IOrganizationalKnowledge extends Document {
  userId: string;
  companyName?: string;
  participants: Participant[];
  policies: Policy[];
  projects: Project[];
  definitions: Definition[];
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantSchema = new Schema({
  name: { type: String, required: true },
  role: { type: String, required: true },
}, {_id:false});

const PolicySchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
}, {_id:false});

const ProjectSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  
}, {_id:false});

const DefinitionSchema = new Schema({
  term: { type: String, required: true },
  meaning: { type: String, required: true },
}, {_id:false});

const OrganizationalKnowledgeSchema = new Schema<IOrganizationalKnowledge>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, optional: true },
    participants: [ParticipantSchema],
    policies: [PolicySchema],
    projects: [ProjectSchema],
    definitions: [DefinitionSchema],
  },
  { timestamps: true }
);

export const OrganizationalKnowledge =
  mongoose.models.OrganizationalKnowledge ||
  mongoose.model<IOrganizationalKnowledge>(
    "OrganizationalKnowledge",
    OrganizationalKnowledgeSchema
  );
