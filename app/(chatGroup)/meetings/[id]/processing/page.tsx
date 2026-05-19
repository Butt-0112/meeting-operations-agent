"use client";

import React, { useState, useEffect, useContext } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs"; 
import { InterruptContext } from "@/InterruptContext/context";
 
import { Timeline } from "@/components/ui/timeline";


export default function ProcessingPage({
  params,
}) {
  const router = useRouter();
  const { userId } = useAuth();
  const { setInterrupt, agentSteps, setAgentSteps, setPageTitle } = useContext(InterruptContext);
  const { id } = React.use(params) as any;

  const [meeting, setMeeting] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    if (!userId) return;

    fetchMeeting();
    return () => {setPageTitle(''); setAgentSteps([])}
  }, [id, userId]);
  const fetchMeeting = async () => {
    try {
      const response = await fetch(`/api/meetings/${id}?userId=${userId}`);

      if (!response.ok) {
        throw new Error("Failed to load meeting");
      }

      const data = await response.json(); 
      if (!(data.meeting)) {
        router.push("/meetings");
        return;
      }
      if(data.meeting.status ==='completed'){
        return router.push(`/meetings/${id}`)
      }
        setMeeting(data.meeting);
      setPageTitle(data.meeting.title)
    } catch (err: any) {
      // router.push("/meetings");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
   

  if (isLoading) {
    return (
      <div className="h-full flex items-center bg-gradient-to-br from-slate-50 to-slate-100  px-4">
        <div className="max-w-7xl mx-auto text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-slate-600">Analyzing the meeting...</p>
        </div>
      </div>
    );
  }
  return (
    <>

      <Timeline meetingId={meeting?.meetingId} events={agentSteps} />
    </>
  );
}
