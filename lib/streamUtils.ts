
export const meetingStreamHandler = async(stream:any, body:any , setAgentSteps:any )=>{
  await stream(body, 
    (event:any)=>{
      console.log('event' , event)
      if(event.type==='data'){

        setAgentSteps(prev=> [...prev, event.data])
      }
    
    }, 
  )
  
}