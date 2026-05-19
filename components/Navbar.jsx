'use client'
import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'
import { ChevronLeft } from 'lucide-react'
import React from 'react'
import { Button } from './ui/button'
import { SidebarTrigger, useSidebar } from './ui/sidebar'
import { useRouter } from 'next/navigation'
import { useInterruptContext } from '@/InterruptContext/state'

const Navbar = () => {
  const { isMobile } = useSidebar()
  const { pageTitle } = useInterruptContext()
  const router = useRouter()

  return (
    <div className={`bg-sidebar z-30 top-0 border-b sticky flex ${isMobile ? 'justify-between' : 'justify-end'}  items-center p-3`}>
      {isMobile && <div>
        <SidebarTrigger />
      </div>}
      <div className="flex justify-between w-full">

        <Button onClick={() => router.back()} variant="outline" size="icon" aria-label="Go Back">
          <ChevronLeft />
        </Button>
        <h2 className="px-8 sticky top-0 backdrop-blur-sm z-[1000]   scroll-m-20  text-xl md:text-2xl line-clamp-1 font-semibold tracking-tight first:mt-0">
          {pageTitle}
        </h2>
        <SignedIn>
          <UserButton />
        </SignedIn>
      </div>

      <SignedOut>
        <div className="flex gap-2 justify-end">
          <SignInButton>
            <Button variant='ghost'>Login</Button>
          </SignInButton>
          <SignUpButton>
            <Button>Signup</Button>
          </SignUpButton>
        </div>
      </SignedOut>
    </div>
  )
}

export default Navbar