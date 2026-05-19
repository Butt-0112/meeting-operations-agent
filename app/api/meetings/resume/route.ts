import { meetingOperationAgent } from "@/app/ai/MeetingOperationAgent";
import { streamMeetingProcessing } from "../process/route";
import { Command } from "@langchain/langgraph";
import { auth } from "@clerk/nextjs/server";

export async function POST(req:Request){
     const { id ,response} = await req.json();
     console.log(response)
     const {userId} =await auth()
       const config: any = {
      configurable: {
        thread_id: id,
        userId,
      },
      id
    };
    const resumeStream = await meetingOperationAgent.stream(
        new Command({resume:response }),
        {streamMode: ['updates'], ...config}
    )
     const stream = new ReadableStream({
      async start(controller) {
        await streamMeetingProcessing(id, userId, controller, resumeStream);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });

}