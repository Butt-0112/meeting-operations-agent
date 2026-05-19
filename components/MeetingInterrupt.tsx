'use client'
import { Button } from "./ui/button"; 
import React, { useState } from "react";
 
import MarkdownEditor, { bold, code, defaultCommands, fullscreen, header, italic, olist, preview, quote, redo, ulist, underline, undo } from "@uiw/react-markdown-editor"
import { useInterruptContext } from "@/InterruptContext/state";
import { BadgeAlert, Check, Mail, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";

export default function MeetingInterrupt({ payload, onSubmit }) {
  if (!payload) return null;

  const { type, reason, data } = payload.value;
  const tool_calls = data?.toolsRequested
  const { interrupt, setInterrupt } = useInterruptContext()
  const [emailDraft, setEmailDraft] = useState(data?.emailDraft || '')
  
  const handleSubmit = async (data: any) => {
    await onSubmit(data)

  }
  const handleAbort = () => {
    setInterrupt(null)
    onSubmit({aborted: true})

  }
  return (
    <div className="  w-[94%]  rounded-lg bg-gray-50 mt-3">

      {type === 'action-confirm' && (
        <div className="flex gap-2 mt-2">
          <Button

            onClick={() => onSubmit(true)}
          >
            <Check className="h-4 w-4" />
            Approve
          </Button>
          <Button
            variant="outline"
            onClick={() => onSubmit('no')}
          >
            <X className="h-4 w-4" />
            Cancel
          </Button>
        </div>
      )}
      {type === 'edit-submit' && (
    
        <div>
          <Accordion  type="single" collapsible defaultValue={'draft'}>
            <AccordionItem   value="draft">
              <AccordionTrigger   className="text-orange-700 flex items-center">
                <BadgeAlert data-icon='inline-center' className=" size-4" />
                Review/Edit the Email Draft </AccordionTrigger>

              <AccordionContent className="h-full pb-0" >

                <MarkdownEditor spellCheck={true} toolbars={[undo, redo,bold, italic, header, underline,quote,olist,ulist ]}  onChange={(value) => { setEmailDraft(value) }}  visible={true}  toolbarsMode={[preview]} maxHeight="300px" value={emailDraft} />
                <div className="flex justify-between py-2 items-center">
                <span className="font-semibold">Edit the draft and submit</span>
                <div className="flex gap-2">
                <Button variant="destructive" className="-red-500" onClick={()=>handleAbort()} >Abort</Button>
                <Button onClick={() => { onSubmit({ emailDraft }) }} >Submit</Button>
                </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}
    </div>
  );
}
