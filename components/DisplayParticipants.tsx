"use client"

import * as React from "react"

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { parseCSSVariable } from "motion/react"
import { User, UserCircle } from "lucide-react"

interface Participant {
  name: string
  email: string
  role: string
}

export function SelectParticipants({ 
  participants, 
  selectedParticipants, 
  setSelectedParticipants 
}: { 
  participants: Participant[]
  selectedParticipants: Participant[]
  setSelectedParticipants: React.Dispatch<React.SetStateAction<Participant[]>>
}) {
  const anchor = useComboboxAnchor()
  // const [selectedParticipants, setSelectedParticipants] = React.useState<Participant[]>([])

  const handleValueChange = (newValues: Participant[]) => {
    setSelectedParticipants(newValues)
    console.log("Selected participants:", newValues)
  }

  return (
    <div className="w-full">
      <Combobox
        multiple
        autoHighlight
        items={participants || []}
        value={selectedParticipants}
        onValueChange={handleValueChange}
      >
        <label htmlFor="title" className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
          <UserCircle className="w-4 h-4" />
          Select Meeting Participants
        </label>

        <ComboboxChips ref={anchor} className="w-full">
          <ComboboxValue>
            {(values: Participant[]) => (
              <React.Fragment>
                {values.map((participant,idx) => (
                  <ComboboxChip key={idx}>
                    {participant.name}
                    <span className="text-xs text-gray-500 ml-1">({participant.role})</span>
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput className="w-full" placeholder="Select participant" />
              </React.Fragment>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No participants found.</ComboboxEmpty>
          <ComboboxList>
            {(item: Participant, index) => (
              <ComboboxItem key={index} value={item}>
                <div className="flex flex-col">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-xs text-gray-400">{item.role}</span>
                </div>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
