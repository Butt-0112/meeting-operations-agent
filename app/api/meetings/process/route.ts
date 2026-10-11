 import {
  getMeeting,
 
  updateMeetingState,
  updateMeetingStatus,
} from "@/lib/dbUtils/meetingUtils";
import { meetingOperationAgent } from "@/app/ai/MeetingOperationAgent"; 
import dbConnect from "@/lib/dbUtils/dbConnection";
import { transformEvent } from "@/types/agentUIEvents";
import { auth } from "@clerk/nextjs/server";
 
 
export const runtime = "nodejs";

export async function streamMeetingProcessing(
  meeting:any,  
  userId: string,
  controller: ReadableStreamController<Uint8Array>,
  existingStream?: any
) {
  const encoder = new TextEncoder();
 

  const {meetingId, title, transcript, createdAt, participants} = meeting
  try {
   
    // Update status to processing
    await updateMeetingStatus(meetingId, userId, "processing");

    // Initialize agent state with proper typing
    const initialState: any = {
      transcript: transcript,
      organizationId: userId,
      meetingMetadata: {
        title: title,
        source: "upload" as const,
        date: createdAt,
      },
      orgStructuredData:{
        participants:participants
      }
    };

    const config: any = {
      configurable: {
        thread_id: meetingId,
        userId,
      },
      meetingId
    };

    // Run actual agent and emit semantic events for each node
  
      for await (const chunk of existingStream?? await meetingOperationAgent.stream(
        initialState,
        { streamMode: ['updates'], ...config }
      )) {
        for (const [nodeNum, state] of Object.entries(chunk)) {
          const updatedState = state as any;
          console.log(`Node ${nodeNum} updated:`, updatedState);
          // Skip non-node entries
          if (typeof updatedState === 'string' && updatedState.toLowerCase().includes('updates')) {
            continue;
          }

          // Check for interrupts (human-in-the-loop)
          if (updatedState?.__interrupt__) {
              controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ type: "interrupt", data: updatedState?.__interrupt__[0]})}\n\n`)
             );
             continue
          } 
          const nodeName = Object.keys(updatedState)[0]
          const transformedEvent = transformEvent(nodeName, updatedState[nodeName])
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({type:'data' , data: transformedEvent})}\n\n`)
          )
          await updateMeetingState(meetingId, userId, transformedEvent)
        }
      }

      // Send final results before closing stream
     
      // Claw=ose the stream
      await updateMeetingStatus(meetingId, userId, 'completed')
      controller.close();

    } catch(e){
      console.error(e);
      // Notify client of error and close stream
      await updateMeetingStatus(meetingId, userId, 'completed')

      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: "error", message: e instanceof Error ? e.message : "Unknown error" })}\n\n`)
      );
      controller.close();
    }
  }
export async function POST(
  req: Request
) {
  try {
    const { id } = await req.json();
    const userId = (await auth()).userId
    await dbConnect();
 
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify meeting exists
    const meeting = await getMeeting(id, userId);

    // Return SSE stream
    const stream = new ReadableStream({
      async start(controller) {
        await streamMeetingProcessing(meeting,  userId, controller);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("Meeting process error:", error);
    return Response.json(
      { error: error.message || "Failed to process meeting" },
      { status: error.message?.includes("not found") ? 404 : 500 }
    );
  }
}
