"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Eye, FileText, X, Loader } from "lucide-react";

interface Meeting {
  meetingId: string;
  title: string;
  status: "draft" | "processing" | "completed" | "archived";
  createdAt: string;
  _id: string;
}

export default function MeetingsDashboard() {
  const { userId } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) 
    {
   
     setIsLoading(false)
      return;
    }

    fetchMeetings();
  }, [userId]);

  const fetchMeetings = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/meetings?userId=${userId}`);
      if (!response.ok) throw new Error("Failed to load meetings");

      const data = await response.json();
      setMeetings(data.meetings || []);
    } catch (err: any) {
      setError(err.message);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
const [isPending, startTransition] = useTransition();
const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

const handleDelete = (meetingId: string) => {
  // 1. Snapshot current state in case we need to roll back
  const previousMeetings = meetings;
  setPendingIds((prev) => new Set(prev).add(meetingId));
 
  startTransition(async () => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}`, {
        method: "DELETE",
        body: JSON.stringify({ userId }),
      });
      
      if (!response.ok) throw new Error("Failed to delete meeting");
      const data =await response.json()
      setMeetings((prev) => prev.filter((m) => m.meetingId !== meetingId));
      setMeetings((prev)=> [...prev, data.updated])
      
    } catch (err: any) {
      // 4. Revert if it fails
      setMeetings(previousMeetings);
      setError(err.message);
      console.error(err);
    } finally {
        setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(meetingId);
        return next;
      });
    }
  });
};

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "processing":
        return "bg-blue-100 text-blue-800";
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "archived":
        return "bg-gray-200 text-gray-700";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-10 h-10" />
              Meeting Operations
            </h1>
            <p className="text-slate-600 mt-1">Process and analyze meeting transcripts</p>
          </div>
          <Link href="/meetings/new">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center gap-2">
              <Plus className="w-5 h-5" />
              New Meeting
            </Button>
          </Link>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border flex justify-between items-center border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
            {error}
            <X className="w-4 h-4 cursor-pointer" onClick={()=> setError('')} />
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex h-full justify-center items-center">


            <div className="text-center h-full py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-slate-600">Loading meetings...</p>
          </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && meetings.length === 0 && (
          <Card className="p-12 text-center bg-white">
            <FileText className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-semibold text-slate-900 mb-2">
              No meetings yet
            </h2>
            <p className="text-slate-600 mb-6">
              Create your first meeting to get started with meeting analysis
            </p>
            <Link href="/meetings/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                Create First Meeting
              </Button>
            </Link>
          </Card>
        )}

        {/* Meetings Grid */}
        {!isLoading && meetings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {meetings.map((meeting) => (
              <Card key={meeting._id} className="bg-white hover:shadow-lg transition-shadow p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-semibold text-lg text-slate-900 flex-1 pr-2">
                    {meeting.title}
                  </h3>
                  <Badge className={getStatusColor(meeting.status)}>
                    {getStatusLabel(meeting.status)}
                  </Badge>
                </div>

                <p className="text-sm text-slate-500 mb-4">
                  {new Date(meeting.createdAt).toLocaleDateString()}
                </p>

                <div className="flex gap-2">
                  {meeting.status !== "draft" && (
                    <Link href={`/meetings/${meeting.meetingId}`} className="flex-1">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2">
                        <Eye className="w-4 h-4" />
                        View
                      </Button>
                    </Link>
                  )}
                  {meeting.status === "draft" && (
                    <Link href={`/meetings/${meeting.meetingId}/processing`} className="flex-1">
                      <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                        Process
                      </Button>
                    </Link>
                  )}
                  <button
                    onClick={() => handleDelete(meeting.meetingId)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      disabled={pendingIds.has(meeting.meetingId)}
                  >
                   {pendingIds.has(meeting.meetingId) ? <Loader className="animate-spin" /> :
                    <Trash2 className="w-5 h-5" />
                   }
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
