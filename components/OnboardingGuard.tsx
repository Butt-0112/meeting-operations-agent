"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter, usePathname } from "next/navigation";

interface OnboardingGuardProps {
  children: React.ReactNode;
}

/**
 * Client component that checks onboarding status and redirects
 * Place this wrapper in the root layout to protect routes
 */
export function OnboardingGuard({ children }: OnboardingGuardProps) {
  const { userId, isLoaded } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    // Pages that should not require onboarding check
    const publicPaths = ["/sign-in", "/sign-up", "/onboarding"];

    // Skip check on public pages
    if (publicPaths.includes(pathname)) {
      setIsChecking(false);
      setHasChecked(true);
      return;
    }

    // If not authenticated, don't check
    if (!userId) {
      setIsChecking(false);
      setHasChecked(true);
      return;
    }

    // Only check once per auth state
    if (hasChecked) return;

    async function checkOnboarding() {
      try {
        const response = await fetch("/api/onboarding/check");

        if (!response.ok) {
          console.error("Failed to check onboarding status");
          setIsChecking(false);
          return;
        }

        const data = await response.json();

        // Redirect to onboarding if not completed
        if (!data.isOnboarded) {
          router.push("/onboarding");
          return;
        }

        setIsChecking(false);
      } catch (error) {
        console.error("Error checking onboarding status:", error);
        setIsChecking(false);
      }
    }

    checkOnboarding();
  }, [userId, isLoaded, pathname, hasChecked, router]);

  // Show loading state while checking
  if (isChecking) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
