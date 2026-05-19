import {
  getMeeting,
  updateMeetingStatus,
} from "@/lib/dbUtils/meetingUtils";
import { auth } from "@clerk/nextjs/server";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  { params }: { params:  Promise<{ id: string }> }
) {
  try {
    
    const userId =  (await auth()).userId
    
    const {id} = await params;
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const meeting = await getMeeting(id, userId);
    console.log(meeting)
 
    return Response.json({
      meeting
    });
  } catch (error: any) {
    console.error("Get meeting error:", error);
    return Response.json(
      { error: error.message || "Failed to get meeting" },
      { status: error.message?.includes("not found") ? 404 : 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params:  Promise<{ id: string }> }
) {
  try {
    const url = new URL(req.url);
    const userId =  (await auth()).userId
    
    
    const {id} = await params;

    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify meeting exists and user owns it
    await getMeeting(id, userId);

    // Delete meeting (soft delete by archiving)
    const updated = await updateMeetingStatus(id, userId, "archived");

    return Response.json({ success: true, updated });
  } catch (error: any) {
    console.error("Delete meeting error:", error);
    return Response.json(
      { error: error.message || "Failed to delete meeting" },
      { status: error.message?.includes("not found") ? 404 : 500 }
    );
  }
}
