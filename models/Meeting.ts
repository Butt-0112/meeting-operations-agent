import mongoose from "mongoose";

const ParticipantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
    },
    email: {
      type: String,
    },
  },
  { _id: false }
);

const DecisionSchema = new mongoose.Schema(
  {
    _id: mongoose.Schema.Types.ObjectId,
    text: {
      type: String,
      required: true,
    },
    decidedBy: {
      type: String,
    },
    rationale: {
      type: String,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const ActionItemSchema = new mongoose.Schema(
  {
    _id: mongoose.Schema.Types.ObjectId,
    task: {
      type: String,
      required: true,
    },
    owner: {
      type: String,
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    evidence: {
      type: String,
    },
  },
  { _id: true }
);

const RiskSchema = new mongoose.Schema(
  {
    _id: mongoose.Schema.Types.ObjectId,
    description: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    mitigation: {
      type: String,
    },
  },
  { _id: true }
);
 

const MeetingSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    owner_user_id: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    transcript: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "processing", "completed", "archived"],
      default: "draft",
    },
    executiveSummary: {
      type: String,
    },
    participants: [ParticipantSchema],
    decisions: [DecisionSchema],
    actionItems: [ActionItemSchema],
    risks: [RiskSchema],
   
    keyTopics: [String],
    ambiguities: [String],
    events: [mongoose.Schema.Types.Mixed],
    requiresHuman: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const Meeting =
  mongoose.models.Meeting || mongoose.model("Meeting", MeetingSchema);

export default Meeting;
