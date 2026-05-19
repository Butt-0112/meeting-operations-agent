'use client'
import { BookText, Calendar, ChevronUp, Home, Inbox, MoreHorizontal, Search, Settings, SquarePen, User2, FileText } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
 
import Link from "next/link"
 
// Menu items.
const items = [
  
  {
    title: "Meetings",
    url: "/meetings",
    icon: FileText,
  },
   

  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
]

export function AppSidebar() { 
  const {  open,openMobile} = useSidebar()
 
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>

      <div className="flex justify-start">

        <SidebarTrigger className="" />
      </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton  asChild>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
  
      </SidebarContent>
    </Sidebar>
  )
}