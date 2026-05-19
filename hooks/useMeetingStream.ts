import { useState, useCallback } from "react";

interface StreamEvent {
  type: "step" | "data" | "complete" | "error";
  step?: string;
  progress?: number;
  data?: any;
  error?: string;
  results?: any;
  timestamp?: string;
}

interface UseMeetingStreamReturn {
  isStreaming: boolean;
  currentStep: string | null;
  progress: number;
  eventData: any;
  error: string | null;
  stream: (meetingId: string, onEvent?: (event: StreamEvent) => void) => Promise<any>;
}

export function useMeetingStream(): UseMeetingStreamReturn {
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStep, setCurrentStep] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [eventData, setEventData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const stream = useCallback(
    async (
      meetingId: string,
      onEvent?: (event: StreamEvent) => void
    ): Promise<any> => {
      setIsStreaming(true);
      setError(null);
      setProgress(0);
      setCurrentStep(null);
      setEventData(null);

      try {
        const response = await fetch(
          `/api/meetings/${meetingId}/process`,
          {
            method: "POST",
          }
        );

        if (!response.ok) {
          throw new Error("Failed to start meeting stream");
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No response stream");
        }

        const decoder = new TextDecoder();
        let buffer = "";
        let result: any = null;

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");

          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const event = JSON.parse(line.slice(6)) as StreamEvent;

                if (event.type === "step") {
                  setCurrentStep(event.step || null);
                  setProgress(event.progress || 0);
                  onEvent?.(event);
                } else if (event.type === "data") {
                  setEventData(event.data);
                  onEvent?.(event);
                } else if (event.type === "complete") {
                  result = event.results;
                  setProgress(100);
                  onEvent?.(event);
                } else if (event.type === "error") {
                  setError(event.error || "An error occurred");
                  onEvent?.(event);
                }
              } catch (e) {
                console.error("Failed to parse event:", e);
              }
            }
          }
        }

        setIsStreaming(false);
        return result;
      } catch (err: any) {
        setError(err.message || "Stream connection failed");
        setIsStreaming(false);
        throw err;
      }
    },
    []
  );

  return {
    isStreaming,
    currentStep,
    progress,
    eventData,
    error,
    stream,
  };
}
