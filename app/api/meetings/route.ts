import { createMeeting, listUserMeetings } from "@/lib/dbUtils/meetingUtils";
import { auth } from "@clerk/nextjs/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { title, transcript, userId , participants} = await req.json();

    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!title || !transcript) {
      return Response.json(
        { error: "Title and transcript are required" },
        { status: 400 }
      );
    }

    const meeting = await createMeeting({
      userId,
      title,
      transcript,
      participants
    });

    return Response.json(meeting, { status: 201 });
  } catch (error: any) {
    console.error("Meeting creation error:", error);
    return Response.json(
      { error: error.message || "Failed to create meeting" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const userId =  (await auth()).userId

    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limit = parseInt(url.searchParams.get("limit") || "20");
    const skip = parseInt(url.searchParams.get("skip") || "0");
    const status = url.searchParams.get("status");

    const result = await listUserMeetings(userId, {
      limit,
      skip,
      status: status || undefined,
    });

    return Response.json(result);
  } catch (error: any) {
    console.error("Meeting list error:", error);
    return Response.json(
      { error: error.message || "Failed to list meetings" },
      { status: 500 }
    );
  }
}
