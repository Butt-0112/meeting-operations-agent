// hooks/useStream.ts
import { InterruptContext } from "@/InterruptContext/context";
import { useInterruptContext } from "@/InterruptContext/state";
import {  useState } from "react";
import { toast } from "sonner";

export  function useStream(endpoint: string) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [tool_calls, set_tool_calls ] = useState([])
  const {setStreamError, setInterrupt} = useInterruptContext()
  async function stream(body: any, onDelta: (chunk: string) => void,  onDone?: () => void) {
    setIsStreaming(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to connect to stream");
      
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const events = text
          .split("\n\n")
          .filter((line) => line.startsWith("data: "))
          .map((line) => JSON.parse(line.replace("data: ", "")));

        for (const event of events) {
         
            if(event.type === 'data'){
            onDelta(event)
          }
          else if(event.type==='interrupt'){

            console.log('interrupt' ,event)
            setInterrupt(event.data)
          }else if( event.type === "error"){
            console.log('error event' ,event)
            toast.error(event.message|| 'An unexpected error occurred!', {position: 'top-center'})
            setStreamError(event.message || 'An unexpected error occurred!')
          }
        }
      }
      onDone?.();
      toast.success("Meeting Operation Completed Successfully!", {position: "top-center"})
    } catch (err) {
      console.error("Stream error:", err);
         toast.error(err, {position: 'top-center'})
         
    } finally {
      setIsStreaming(false);
    }
  }

  return { stream, tool_calls, isStreaming, set_tool_calls };
}
