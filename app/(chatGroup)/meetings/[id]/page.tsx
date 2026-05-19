"use client";

import React, { useState, useEffect, useContext } from "react";
import { useAuth } from "@clerk/nextjs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Save,
  Loader2,
} from "lucide-react";
import { Timeline } from "@/components/ui/timeline";
import { InterruptContext } from "@/InterruptContext/context";
import { useInterruptContext } from "@/InterruptContext/state";

interface Participant {
  name: string;
  role: string;
  email?: string;
}

interface Decision {
  _id: string;
  text: string;
  decidedBy?: string;
  rationale?: string;
}

interface ActionItem {
  _id: string;
  task: string;
  owner?: string;
  deadline?: string;
  status?: string;
  priority?: string;
}

interface Risk {
  _id: string;
  description: string;
  severity?: string;
  mitigation?: string;
}

interface OpenQuestion {
  question: string;
  context?: string;
}

interface Meeting {
  meetingId: string;
  title: string;
  executiveSummary: string;
  participants: Participant[];
  decisions: Decision[];
  actionItems: ActionItem[];
  risks: Risk[];
  events: any;
  openQuestions: OpenQuestion[];
}
 

 
export default function MeetingResultsPage({
  params,
}: any) {
  const { userId } = useAuth();
  const {setPageTitle} = useInterruptContext()
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
 
  const {id } = React.use(params) as any
  useEffect(() => {
    if (!userId) return;

    fetchMeeting();
    return ()=> setPageTitle('')
  }, [id, userId]); 
  const fetchMeeting = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/meetings/${id}?userId=${userId}`);

      if (!response.ok) {
        throw new Error("Failed to load meeting");
      }

      const data = await response.json();
      setMeeting(data.meeting); 
      setPageTitle(data.meeting.title)
    } catch (err: any) {
      setError(err.message);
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
          <p className="mt-4 text-slate-600">Loading meeting data...</p>
        </div>
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="h-full flex items-center bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-red-50 border-red-200 p-6">
            <p className="text-red-800 font-semibold">Error Loading Meeting</p>
            <p className="text-red-700 mt-1">{error || "Meeting not found"}</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
 
    <Timeline meetingId={meeting.meetingId} events={meeting.events} />
    </>
  );
}
