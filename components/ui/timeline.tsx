"use client";
import {
  useMotionValueEvent,
  useScroll,
  useTransform,
  motion,
} from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import SectionRenderer from "../SectionRenderer";
import { useInterruptContext } from "@/InterruptContext/state";
import { useStream } from "@/hooks/useStream";
import { meetingStreamHandler } from "@/lib/streamUtils";
import MeetingInterrupt from "../MeetingInterrupt";
export const Timeline = ({ events, meetingId }: { events: any, meetingId: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { interrupt, setInterrupt, setAgentSteps } = useInterruptContext()
  const interruptStream = useStream('/api/meetings/resume')

  const handleInterruptSubmit = async (response) => {
    setInterrupt(null)
    const { stream } = interruptStream
    await meetingStreamHandler(stream, { response, id: meetingId }, setAgentSteps)
  }
  return (
    <div
      className="w-full bg-white dark:bg-neutral-950 font-sans "
      ref={containerRef}
    >

      <div ref={ref} className="relative max-w-7xl mx-auto ">
        {
          events.map((event, index) => (
            <div
              key={event.stepId}
              className="flex justify-start md:gap-10 pt-10"
            >
              <div className="  flex flex-col md:flex-row z-40 items-center top-40 self-start max-w-xs lg:max-w-sm md:w-[3%]">
                <div className="h-10 absolute left-3 md:left-3 w-10 rounded-full bg-white dark:bg-black flex items-center justify-center">
                  <div className="h-4 w-4 rounded-full bg-neutral-200 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 p-2" />
                </div>

              </div>
              <div className="relative pl-20  pr-4 md:pl-4 w-full">

                <Card key={event.stepId} className="w-full ">
                  <CardHeader>
                    <CardTitle>{event.title} </CardTitle>
                    <CardDescription>
                      {event.message}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="multiple" className="" defaultValue={[event.preview[0]?.value]}>
                      {event.preview.map((item) => (
                        <AccordionItem key={item.value} value={item.value}>
                          <AccordionTrigger>{item.trigger}</AccordionTrigger>
                          <AccordionContent className="h-full px-4">
                            <SectionRenderer section={item.preview} />
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))
        }
        {interrupt && <div className="flex justify-end sticky bottom-2 p-4">
          <MeetingInterrupt payload={interrupt} onSubmit={async (response) => { await handleInterruptSubmit(response) }} />
        </div>
        }

        <div className="absolute left-8 top-0 w-[2px] h-full bg-neutral-200">
          <motion.div
            className="absolute top-0 w-[2px] bg-gradient-to-b from-purple-500 via-blue-500 to-transparent rounded-full"
          />
        </div>
      </div>
    </div>
  );
};
