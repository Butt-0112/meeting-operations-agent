'use client'
import { AppSidebar } from "@/components/ChatSidebar";
import Navbar from "@/components/Navbar";
 
import { useSelectedLayoutSegment } from "next/navigation";

export default function ChatGroupLayout({ children }) {
 
  return (
    <div className="flex w-full h-screen overflow-hidden">
      <AppSidebar />

      <main className="flex-1 flex flex-col overflow-hidden">
        <Navbar />

        <div className="flex-1 overflow-x-hidden overflow-y-auto">
           { children}
 
        </div>
      </main>
    </div>
  );
}
