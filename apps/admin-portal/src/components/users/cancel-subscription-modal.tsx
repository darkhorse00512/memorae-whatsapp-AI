"use client";

import { useState } from "react";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@imaginecalendar/ui/dialog";
import { Button } from "@imaginecalendar/ui/button";
import { Textarea } from "@imaginecalendar/ui/textarea";
import { Label } from "@imaginecalendar/ui/label";
import { Checkbox } from "@imaginecalendar/ui/checkbox";
import { useToast } from "@imaginecalendar/ui/use-toast";
import { Ban, AlertTriangle } from "lucide-react";

interface CancelSubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: string;
    email: string;
    name?: string;
    plan?: string;
    subscriptionStatus?: string;
  };
  onSuccess: () => void;
}

export function CancelSubscriptionModal({
  open,
  onOpenChange,
  user,
  onSuccess,
}: CancelSubscriptionModalProps) {
  const { toast } = useToast();
  const trpc = useTRPC();
  const [reason, setReason] = useState("");
  const [immediate, setImmediate] = useState(false);

  const cancelSubscriptionMutation = useMutation(
    trpc.admin.cancelUserSubscription.mutationOptions({
      onSuccess: () => {
        toast({
          title: "Subscription cancelled",
          description: `${user.email}'s subscription has been cancelled ${immediate ? "immediately" : "at period end"}.`,
        });
        setReason("");
        setImmediate(false);
        onOpenChange(false);
        onSuccess();
      },
      onError: (error) => {
        toast({
          title: "Cancellation failed",
          description: error.message || "Failed to cancel subscription",
          variant: "destructive",
        });
      },
    })
  );

  const handleCancel = () => {
    cancelSubscriptionMutation.mutate({
      userId: user.id,
      reason: reason.trim() || undefined,
      immediate,
    });
  };

  const canCancel = ["active", "paused"].includes(user.subscriptionStatus || "");

  if (!canCancel) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ban className="h-5 w-5 text-muted-foreground" />
              Cannot Cancel Subscription
            </DialogTitle>
            <DialogDescription>
              This user's subscription is already cancelled or cannot be cancelled.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="rounded-lg border bg-muted/50 p-5">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Current Status</h4>
                <div className="rounded-md bg-background/50 p-4 space-y-2.5">
                  <div className="text-sm">
                    <span className="font-medium text-muted-foreground">Plan:</span>
                    <span className="ml-2 text-foreground">{user.plan || "trial"}</span>
                  </div>
                  <div className="text-sm">
                    <span className="font-medium text-muted-foreground">Status:</span>
                    <span className="ml-2 text-foreground">{user.subscriptionStatus || "active"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-destructive" />
            Cancel Subscription
          </DialogTitle>
          <DialogDescription>
            This will cancel the user's subscription and stop future billing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-5">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
              <div className="space-y-3 flex-1">
                <h4 className="font-semibold text-destructive">Cancellation Impact</h4>
                <div className="text-sm text-muted-foreground space-y-3">
                  <div>
                    <p className="font-medium mb-1.5"><strong>Immediate cancellation:</strong></p>
                    <ul className="list-disc list-inside ml-2 space-y-1">
                      <li>User loses access immediately</li>
                      <li>WhatsApp integration stops working</li>
                      <li>No refund for remaining period</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium mb-1.5"><strong>Cancel at period end:</strong></p>
                    <ul className="list-disc list-inside ml-2 space-y-1">
                      <li>User keeps access until current period ends</li>
                      <li>No charges for next billing cycle</li>
                      <li>Graceful transition period</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-sm">User Details</h4>
            <div className="rounded-md bg-muted/30 p-4 space-y-2.5">
              <div className="text-sm">
                <span className="font-medium text-muted-foreground">Name:</span>
                <span className="ml-2 text-foreground">{user.name || "Not provided"}</span>
              </div>
              <div className="text-sm">
                <span className="font-medium text-muted-foreground">Email:</span>
                <span className="ml-2 text-foreground">{user.email}</span>
              </div>
              <div className="text-sm">
                <span className="font-medium text-muted-foreground">Plan:</span>
                <span className="ml-2 text-foreground">{user.plan}</span>
              </div>
              <div className="text-sm">
                <span className="font-medium text-muted-foreground">Status:</span>
                <span className="ml-2 text-foreground">{user.subscriptionStatus}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label htmlFor="reason" className="text-sm font-semibold">Reason for cancellation (optional)</Label>
            <Textarea
              id="reason"
              placeholder="e.g., Policy violation, user request, payment issues..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[100px] resize-none"
            />
          </div>

          <div className="flex items-start space-x-3 pt-2">
            <Checkbox
              id="immediate"
              checked={immediate}
              onCheckedChange={(checked) => setImmediate(checked as boolean)}
              className="mt-1"
            />
            <Label htmlFor="immediate" className="text-sm font-medium cursor-pointer leading-relaxed">
              Cancel immediately (user loses access right away)
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={cancelSubscriptionMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleCancel}
            disabled={cancelSubscriptionMutation.isPending}
          >
            {cancelSubscriptionMutation.isPending ? (
              "Cancelling..."
            ) : (
              <>
                <Ban className="mr-2 h-4 w-4" />
                {immediate ? "Cancel Immediately" : "Cancel at Period End"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}