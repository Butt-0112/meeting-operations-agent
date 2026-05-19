"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Check, RefreshCw, MessageSquare, X } from "lucide-react";
import TextareaAutosize from "react-textarea-autosize"
import { InputGroup } from "./ui/input-group";

interface ReviewActionsProps {
  onApprove: () => void;
  onAbort: () => void;
  onRequestChanges: (feedback: string) => void;
  onRegenerate?: () => void;
}

export function ReviewActions({
  onApprove,
  onRequestChanges,
  onAbort,
  onRegenerate
}: ReviewActionsProps) {
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState("");

  return (
    <Card className="mt-6 gap-0">
      <CardHeader className={''}>
        <CardTitle className="text-lg">
          Review and Approval
        </CardTitle>
      </CardHeader>

      <Separator />

      <CardContent className="mt-4">
        <Alert>
          <AlertDescription>
            Review the generated post above. You can approve it, request changes, or regenerate.
          </AlertDescription>
        </Alert>

        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={onApprove}>
            <Check className=" h-4 w-4" />
            Approve Post
          </Button>

          <Button
            variant={showFeedback ? "secondary" : "outline"}
            onClick={() => setShowFeedback(!showFeedback)}
          >
            <MessageSquare className="mr h-4 w-4" />
            Request Changes
          </Button>
          <Button variant="destructive" onClick={onAbort}>
            <X className="" />
            Cancel
          </Button>
          {onRegenerate && (
            <Button variant="ghost" onClick={onRegenerate}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Regenerate
            </Button>
          )}
        </div>

        {showFeedback && (
          <div className="my-4">
            <Label className="text-sm">What should be improved?</Label>
            <InputGroup>
              <TextareaAutosize
                className="flex field-sizing-content min-h-16 w-full resize-none rounded-md bg-transparent px-3 py-2.5 text-base transition-[color,box-shadow] outline-none md:text-sm"
                placeholder="Example: shorten it, more professional tone, add CTA, add hashtags..."
                data-slot="input-group-control"
                rows={12}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </InputGroup>

            <div className="mt-3 flex justify-end">
              <Button
                onClick={() => onRequestChanges(feedback)}
                disabled={!feedback.trim()}
              >
                Send Feedback to AI
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className={''} />
    </Card>
  );
}
