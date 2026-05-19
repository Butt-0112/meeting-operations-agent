"use client";

import { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Type, FileText, ArrowRight } from "lucide-react";
import { processFiles } from "@/lib/processFilesUtils";
import { useStream } from "@/hooks/useStream";
import { meetingStreamHandler } from "@/lib/streamUtils";
 
import { InterruptContext } from "@/InterruptContext/context";
import { SelectParticipants } from "@/components/DisplayParticipants";
import { getOrganizationalKnowledge, getOrganizationalParticipants } from "@/lib/organizationalKnowledgeRetrieval";
export default function NewMeetingPage() {
  const router = useRouter();
  const { userId } = useAuth();
  const [formData, setFormData] = useState({
    title: "",
    transcript: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [contextFile, setContextFile] = useState<{ type: string; url: string; mediaType: string; filename: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMeetingCreated, setIsMeetingCreated] = useState({ id: 'asdfsd' })
  const { agentSteps, setAgentSteps, setInterrupt } = useContext(InterruptContext)
  const [participants, setParticipants ] = useState(null)
  const [selectedParticipants, setSelectedParticipants ] = useState([])
  const { stream } = useStream('/api/meetings/process')
  useEffect(()=>{
    if(userId){
      const fetchparticipants = async()=>{
        const savedKnowledge = await getOrganizationalParticipants(userId)
        const parsed = JSON.parse(savedKnowledge)
        console.log('knowldege', parsed.participants)
        setParticipants(parsed.participants)
      }
      fetchparticipants()
    }
  }, [userId])
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, title: e.target.value });
  };

  const handleTranscriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData({ ...formData, transcript: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };
  const handleContextFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target?.result as string;
        setContextFile({
          type: "file",
          url: base64String,
          mediaType: selectedFile.type,
          filename: selectedFile.name,
        });
        setError(null);
      };
      reader.onerror = () => {
        setError("Failed to read context file");
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleFileUpload = async (uploadFile: File) => {
    const formDataObj = new FormData();
    formDataObj.append("file", uploadFile);
    formDataObj.append("userId", userId || "");

    const response = await fetch("/api/meetings/upload", {
      method: "POST",
      body: formDataObj,
    });

    if (!response.ok) {
      throw new Error("Failed to upload file");
    }

    const data = await response.json();
    return data.transcript;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }
    if(selectedParticipants.length === 0){
      setError("Participants are required!")
      return
    }
    let finalTranscript = formData.transcript;

    // Process file if uploaded
    if (file) {
      try {
        setIsLoading(true);
        finalTranscript = await handleFileUpload(file);
      } catch (err: any) {
        setError(err.message || "Failed to process file");
        setIsLoading(false);
        return;
      }
    }

    if (!finalTranscript.trim()) {
      setError("Transcript or file is required");
      setIsLoading(false);
      return;
    }
    // Create meeting
    try {
      setIsLoading(true);
      const response = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          transcript: finalTranscript,
          userId,
          participants: selectedParticipants
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create meeting");
      }

      const data = await response.json();
      if (contextFile) {
        await processFiles([contextFile], data.meetingId)
      }
      // Redirect to processing page\
      setIsMeetingCreated({ id: data.meetingId })

      meetingStreamHandler(stream, { id: data.meetingId, userId }, setAgentSteps)
      router.push(`/meetings/${data.meetingId}/processing`);
    } catch (err: any) {
      setError(err.message || "Failed to create meeting");
    } finally {
      setIsLoading(false);
    }
  };
 
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-2 mb-2">
              <FileText className="w-10 h-10" />
              New Meeting
            </h1>
            <p className="text-slate-600">Create a new meeting from transcript or uploaded file</p>
          </div>

          {/* Form Card */}
          <Card className="bg-white p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title Field */}
              <div>
                <label htmlFor="title" className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                  <Type className="w-4 h-4" />
                  Meeting Title
                </label>
                <input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={handleTitleChange}
                  placeholder="e.g., Q4 Planning Review"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isLoading}
                />
              </div>

              {/* Transcript Input */}
              <div>
                <label htmlFor="transcript" className="block text-sm font-semibold text-slate-900 mb-2">
                  Transcript
                </label>
                <textarea
                  id="transcript"
                  value={formData.transcript}
                  onChange={handleTranscriptChange}
                  placeholder="Paste your meeting transcript here... or upload a file"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-64 font-mono text-sm"
                  disabled={isLoading}
                />
              </div>
              <div>

              <SelectParticipants selectedParticipants={selectedParticipants} setSelectedParticipants={ setSelectedParticipants} participants={participants} />
              </div>
              {/* File Upload */}
              <div>
                <label htmlFor="file" className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Or Upload File (PDF/DOCX)
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
                  <input
                    id="file"
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                  <label htmlFor="file" className="cursor-pointer block text-center">
                    <div className="text-slate-600">
                      {file ? (
                        <>
                          <p className="font-semibold text-green-600">✓ {file.name}</p>
                          <p className="text-sm text-slate-500 mt-1">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </>
                      ) : (
                        <>
                          <p>Drop your file here or click to select</p>
                          <p className="text-sm text-slate-500 mt-1">PDF or DOCX (max 10MB)</p>
                        </>
                      )}
                    </div>
                  </label>
                </div>
              </div>
              <div>
                <label htmlFor="file" className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Meeting Context - Upload File (PDF/DOCX)
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
                  <input
                    id="contextFile"
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleContextFileChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                  <label htmlFor="contextFile" className="cursor-pointer block text-center">
                    <div className="text-slate-600">
                      {contextFile ? (
                        <>
                          <p className="font-semibold text-green-600">✓ {contextFile.filename}</p>
                          <p className="text-sm text-slate-500 mt-1">
                            {contextFile.mediaType}
                          </p>
                        </>
                      ) : (
                        <>
                          <p>Drop your file here or click to select</p>
                          <p className="text-sm text-slate-500 mt-1">PDF or DOCX (max 10MB)</p>
                        </>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      Start Analysis
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>

          {/* Info Box */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              <span className="font-semibold">Tip:</span> For best results, provide meeting transcripts that include speaker names and clear dialogue.
            </p>
          </div>
        </div>
      </div>
    );
  }
  // if (isMeetingCreated.id) {
  //   return <>
  //     <AccordionCard />
  //   </>

  // }
 