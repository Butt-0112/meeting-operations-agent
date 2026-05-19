import React from 'react'
import { SignUp } from '@clerk/nextjs'

const Page = () => { 
  return (
    <SignUp
      afterSignUpUrl="/onboarding"
      redirectUrl="/onboarding"
    />
  )
}

export default Page