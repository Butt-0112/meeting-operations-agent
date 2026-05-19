import React from 'react'
import { SignUp } from '@clerk/nextjs'

const Page = () => {
  return (
    <div className='flex justify-center items-center h-full'>

      <SignUp
        afterSignUpUrl="/onboarding"
        redirectUrl="/onboarding"
      />
    </div>
  )
}

export default Page