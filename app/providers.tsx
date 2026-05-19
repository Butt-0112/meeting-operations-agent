// app/providers.tsx
"use client";

import InterruptStateProvider from '@/InterruptContext/state'
export default function Providers({ children }) {
  return (

    <InterruptStateProvider>
        {children}
    </InterruptStateProvider>
) 
}
