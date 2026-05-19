'use client'
import { useAuth } from '@clerk/nextjs';
import React, { useContext, useState } from 'react'
const { InterruptContext } = require("./context");


const InterruptStateProvider = ({ children }) => {
    const [interrupt, setInterrupt] = useState(null)
    const [media, setMedia] = React.useState([]);
    const [urlInput, setUrlInput] = React.useState("");
    const [agentSteps, setAgentSteps] = React.useState([])
     const [threads, setThreads] = useState([])
     const [streamError, setStreamError] = useState('')
    const [pageTitle, setPageTitle] = useState('')
    return (
        <InterruptContext.Provider value={{
            interrupt,
            setInterrupt,
            threads,
            setThreads,
            agentSteps,
            setAgentSteps,
            streamError,
            setStreamError,
            setPageTitle,
            pageTitle
        }}>
            {children}
        </InterruptContext.Provider>
    )
}
export const useInterruptContext = () => {
    return useContext(InterruptContext)
}
export default InterruptStateProvider