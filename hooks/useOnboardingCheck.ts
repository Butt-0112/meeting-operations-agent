import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter, usePathname } from "next/navigation";

interface OnboardingStatus {
  isOnboarded: boolean | null;
  isLoading: boolean;
}

/**
 * Hook to check and manage onboarding status
 * Automatically redirects to onboarding if not completed
 */
export function useOnboardingCheck(): OnboardingStatus {
  const { userId, isLoaded } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<OnboardingStatus>({
    isOnboarded: null,
    isLoading: true,
  });

  useEffect(() => {
    async function checkOnboarding() {
      if (!isLoaded || !userId) {
        setStatus({ isOnboarded: null, isLoading: false });
        return;
      }

      // Skip check on onboarding page itself
      if (pathname === "/onboarding") {
        setStatus({ isOnboarded: true, isLoading: false });
        return;
      }

      try {
        const response = await fetch("/api/onboarding/check");

        if (!response.ok) {
          console.error("Failed to check onboarding status");
          setStatus({ isOnboarded: null, isLoading: false });
          return;
        }

        const data = await response.json();
        const isOnboarded = data.isOnboarded;

        setStatus({ isOnboarded, isLoading: false });

        // Redirect to onboarding if not completed
        // Exclude certain pages from redirection
        const excludedPaths = ["/sign-in", "/sign-up", "/api"];
        const shouldRedirect = !isOnboarded && !excludedPaths.some(path => pathname.startsWith(path));

        if (shouldRedirect) {
          router.push("/onboarding");
        }
      } catch (error) {
        console.error("Error checking onboarding status:", error);
        setStatus({ isOnboarded: null, isLoading: false });
      }
    }

    checkOnboarding();
  }, [userId, isLoaded, pathname, router]);

  return status;
}
