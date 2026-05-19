import Meeting from "@/models/Meeting"; 
import dbConnect from "@/lib/dbUtils/dbConnection";
import { v4 as uuidv4 } from "uuid";

export interface CreateMeetingInput {
  userId: string;
  title: string;
  transcript: string;
  participants: Array<any>;
}

export interface MeetingResults {
  executiveSummary?: string;
  participants?: Array<{ name: string; role: string; email?: string }>;
  decisions?: Array<{ text: string; decidedBy?: string; rationale?: string }>;
  actionItems?: Array<{
    task: string;
    owner?: string;
    deadline?: Date;
    status?: "pending" | "in-progress" | "completed";
    priority?: "low" | "medium" | "high";
    evidence?: string;
  }>;
  risks?: Array<{
    description: string;
    severity?: "low" | "medium" | "high";
    mitigation?: string;
  }>;
  openQuestions?: Array<{ question: string; context?: string }>;
  confidence?: number;
  ambiguities?: string[];
  requiresHuman?: boolean;
  keyTopics?: string[];
}

export async function createMeeting(input: CreateMeetingInput) {
  await dbConnect();

  const meetingId = `meeting_${uuidv4()}`;
  const MeetingModel = Meeting as any;

  const meeting = await MeetingModel.create({
    meetingId,
    owner_user_id: input.userId,
    title: input.title,
    transcript: input.transcript,
    status: "draft",
    processingProgress: {
      progress: 0,
      startedAt: new Date(),
    },
    participants: input.participants
  });

  return {
    meetingId: meeting.meetingId,
    _id: meeting._id,
  };
}

export async function getMeeting(meetingId: string, userId: string) {
  await dbConnect();

  const MeetingModel = Meeting as any;
  const meeting = await MeetingModel.findOne({
    meetingId,
    owner_user_id: userId,
  });

  if (!meeting) {
    return null
  }

  return meeting;
}

export async function updateMeetingStatus(
  meetingId: string,
  userId: string,
  status: "draft" | "processing" | "completed" | "archived"
) {
  await dbConnect();

  const MeetingModel = Meeting as any;
  const updated = await MeetingModel.findOneAndUpdate(
    { meetingId, owner_user_id: userId },
    { status, updatedAt: new Date() },
    { new: true }
  );

  if (!updated) {
    throw new Error("Meeting not found or unauthorized");
  }

  return updated;
}
export async function updateMeetingState(
  meetingId: string,
  userId: string,
  event: any
) {
  await dbConnect();

  const MeetingModel = Meeting as any;
  const updated = await MeetingModel.findOneAndUpdate(
    { meetingId, owner_user_id: userId },
    {
      $push: { events: event },
      updatedAt: new Date(),
    },
    { new: true }
  );

  if (!updated) {
    throw new Error("Meeting not found or unauthorized");
  }

  return updated;
}
 
export async function listUserMeetings(
  userId: string,
  filter?: {
    status?: string;
    limit?: number;
    skip?: number;
  }
) {
  await dbConnect();

  const MeetingModel = Meeting as any;
  const query: any = { owner_user_id: userId };

  if (filter?.status) {
    query.status = filter.status;
  }

  const limit = filter?.limit || 20;
  const skip = filter?.skip || 0;

  const meetings = await MeetingModel.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);

  const total = await MeetingModel.countDocuments(query);

  return {
    meetings,
    total,
    hasMore: skip + meetings.length < total,
  };
}
 