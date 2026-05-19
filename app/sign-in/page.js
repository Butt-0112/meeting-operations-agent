import React from 'react'
import { SignIn } from '@clerk/nextjs'

const Page = () => { 
  return (
    <div className='flex justify-center items-center h-full'>


    <SignIn
      afterSignInUrl="/"
      redirectUrl="/"
      />
      </div>
  )
}

export default Page