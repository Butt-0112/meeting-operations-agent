"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { uploadOrganizationalKnowledge } from "@/lib/organizationalKnowledgeUtils";

export default function OnboardingPage() {
  const router = useRouter();
  const { userId } = useAuth();
  const [files, setFiles] = useState<Array<{ type: string; url: string; mediaType: string; filename: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [extractedKnowledge, setExtractedKnowledge] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (selectedFiles) {
      const fileArray = Array.from(selectedFiles);
      const newFiles: Array<{ type: string; url: string; mediaType: string; filename: string }> = [];

      fileArray.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64String = event.target?.result as string;
          newFiles.push({
            type: "file",
            url: base64String,
            mediaType: file.type,
            filename: file.name,
          });
          if (newFiles.length === fileArray.length) {
            setFiles((prevFiles) => [...prevFiles, ...newFiles]);
          }
        };
        reader.onerror = () => {
          setError(`Failed to read file: ${file.name}`);
        };
        reader.readAsDataURL(file);
      });
      setError(null);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError("Please upload at least one document");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const knowledge = await uploadOrganizationalKnowledge(files);
      setExtractedKnowledge(knowledge);
      setSuccess(true);

      // Redirect to meeting page after successful onboarding
      setTimeout(() => {
        router.push("/meetings");
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Failed to process organizational knowledge");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Setup Your Organizational Knowledge</h1>
          <p className="text-slate-600">
            Upload company documents to automatically extract participants, policies, projects, and definitions.
            This helps us better analyze your meetings.
          </p>
        </div>

        {/* Main Card */}
        {!success ? (
          <Card className="bg-white p-8">
            <div className="space-y-6">
              {/* File Upload Area */}
              <div>
                <label className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload Organization Documents
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
                  <input
                    id="files"
                    type="file"
                    multiple
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                  <label htmlFor="files" className="cursor-pointer block text-center">
                    <div className="text-slate-600">
                      <p>Drop your files here or click to select</p>
                      <p className="text-sm text-slate-500 mt-1">
                        PDF or DOCX files (containing organizational info like policies, team members, projects, etc.)
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Uploaded Files List */}
              {files.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Uploaded Files</h3>
                  <div className="space-y-2">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">{file.filename}</p>
                            <p className="text-xs text-slate-500">{file.mediaType}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFile(index)}
                          className="text-xs text-red-600 hover:text-red-700 font-medium"
                          disabled={isLoading}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-4">
                <Button
                  onClick={handleSubmit}
                  disabled={isLoading || files.length === 0}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      Extract Knowledge
                      <Upload className="w-5 h-5" />
                    </>
                  )}
                </Button>
              </div>

              {/* Info Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <span className="font-semibold">What we extract:</span> Company name, employee names & roles,
                  policies, projects, and domain-specific terms. All data is securely stored and used only for
                  meeting analysis.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          /* Success State */
          <Card className="bg-white p-8">
            <div className="text-center space-y-4">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
              <h2 className="text-2xl font-bold text-slate-900">Knowledge Extracted Successfully!</h2>
              <p className="text-slate-600">
                Your organizational knowledge has been extracted and saved. You can now start analyzing meetings.
              </p>

              {/* Summary of Extracted Data */}
              {extractedKnowledge && (
                <div className="grid grid-cols-2 gap-4 mt-6 text-left">
                  {extractedKnowledge.companyName && (
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-600">Company</p>
                      <p className="text-sm font-semibold text-slate-900">{extractedKnowledge.companyName}</p>
                    </div>
                  )}
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-600">Participants</p>
                    <p className="text-sm font-semibold text-slate-900">{extractedKnowledge.participants?.length || 0}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-600">Policies</p>
                    <p className="text-sm font-semibold text-slate-900">{extractedKnowledge.policies?.length || 0}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-600">Projects</p>
                    <p className="text-sm font-semibold text-slate-900">{extractedKnowledge.projects?.length || 0}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg col-span-2">
                    <p className="text-xs text-slate-600">Definitions</p>
                    <p className="text-sm font-semibold text-slate-900">{extractedKnowledge.definitions?.length || 0}</p>
                  </div>
                </div>
              )}

              <p className="text-sm text-slate-500 mt-6">Redirecting to meetings page...</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
