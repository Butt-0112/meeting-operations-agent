import React from 'react'
import { Badge } from "@/components/ui/badge"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { BookCheck, ChevronsUpDown, Dot, UserCheck2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import MarkdownEditor from '@uiw/react-markdown-editor'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea" 
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import Markdown from 'react-markdown'
const IconRenderer = ({ icon }) => {
  switch (icon) {
    case 'person':
      return (
        <UserCheck2 />
      )
    case 'topic':
      return <BookCheck />
  }
}
const SectionRenderer = ({ section }) => {
  const [isOpen, setIsOpen] = React.useState(false)

  switch (section.component) {
    case 'paragraph':
      return (
        section.items.map((item, idx) => (

          <p key={idx} className="leading-5 [&:not(:first-child)]:mt-6">
            {item.label}
          </p>
        ))
      )
    case 'h-4':
      return (
        section.items.map((item, idx) => (

          <h4 key={idx} className="scroll-m-20 text-xl font-semibold tracking-tight">
            {item.label}
          </h4>
        ))
      )
    case 'quote':
      return (
        section.items.map((item, idx) => (
          <blockquote key={idx} className="mt-6 border-l-2 pl-6 italic">
            {item.label}
          </blockquote>
        ))
      )
    case 'editable':
      return (
        section.items.map((item, idx) => (

          <Field key={idx}>
            <FieldLabel htmlFor="textarea-message">{item.label}</FieldLabel>
            <Textarea id="textarea-message" defaultValue={item.value} placeholder="Type your message here." />
          </Field>
        ))
      )
    case 'list':
      return (
        <div>
          <h3 className="font-semibold mb-3">{section.title}</h3>
          <ul className=" grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-center justify-center items-center ">
            {section.items.map((item, idx) => (
              <li key={idx} className="flex border p-4 items-center gap-2 text-sm">
                {item.icon ? <IconRenderer icon={item.icon} /> : <Dot />}
                <div>

                  <span className='font-semibold line-clamp-1 text-left'>{item.label}</span>
                  {item.description && <span className='line-clamp-1 text-left text-gray-500'>{item.description}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'tiles':
      return (
        <div>
          <h3 className="font-semibold mb-3">{section.title}</h3>
          <div className=" grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-center justify-center items-center ">
            {section.items.map((item, idx) => (
              <Item key={idx} variant="outline" className='relative h-full items-start'>

                <ItemContent className='mb-4'>
                  <ItemTitle className='text-left'>{item.label}</ItemTitle>
                  {item.description && <ItemDescription className='text-left'>
                    {item.description}
                  </ItemDescription>}
                </ItemContent>
                {item.badge && <Badge className='bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 absolute bottom-2 right-2'>{item.badge}</Badge>}
              </Item>
            ))}
          </div>
        </div>
      )
    case 'accordion':
      return (
        <div>
          <h3 className="font-semibold mb-3">{section.title}</h3>
          <Accordion type="single" collapsible>
            {section.items.map((item, idx) => (
              <AccordionItem key={idx} value={`item-${idx}`}>
                <AccordionTrigger className="text-sm">
                  <div className="flex items-center gap-2">
                    <span>{item.label}</span>
                    {item.badge && <Badge variant="outline" className="text-xs">{item.badge}</Badge>}
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="text-sm text-gray-600">{item.description}</div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )

    case 'grid':
      return (
 
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full gap-2">
          {section.items.map((item, idx) => (

            <div key={idx} id={idx} className="rounded-md border px-4 py-2 text-sm relative">
              <p className="font-medium">{item.label} </p>
              <p className="text-muted-foreground">{item.description}</p>
              {item.badge && <Badge className='bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 absolute bottom-2 right-2'>{item.badge}</Badge>}      </div>
          ))}
        </div>
      )
    case 'markdown':
      return (
        <MarkdownEditor.Markdown style={{color:'black', backgroundColor:"white"}} source={section.items?.[0].markdown} />
       )

    default:
      return null
  }
}

export default SectionRenderer