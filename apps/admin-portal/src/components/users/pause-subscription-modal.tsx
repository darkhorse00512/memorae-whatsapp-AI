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
import { useToast } from "@imaginecalendar/ui/use-toast";
import { Pause, Info } from "lucide-react";

interface PauseSubscriptionModalProps {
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

export function PauseSubscriptionModal({
  open,
  onOpenChange,
  user,
  onSuccess,
}: PauseSubscriptionModalProps) {
  const { toast } = useToast();
  const trpc = useTRPC();
  const [reason, setReason] = useState("");

  const pauseSubscriptionMutation = useMutation(
    trpc.admin.pauseSubscription.mutationOptions({
      onSuccess: () => {
        toast({
          title: "Subscription paused",
          description: `${user.email}'s subscription has been paused successfully.`,
        });
        setReason("");
        onOpenChange(false);
        onSuccess();
      },
      onError: (error) => {
        toast({
          title: "Pause failed",
          description: error.message || "Failed to pause subscription",
          variant: "destructive",
        });
      },
    })
  );

  const handlePause = () => {
    pauseSubscriptionMutation.mutate({
      userId: user.id,
      reason: reason.trim() || undefined,
    });
  };

  const canPause = user.subscriptionStatus === "active" && user.plan !== "trial";

  if (!canPause) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-muted-foreground" />
              Cannot Pause Subscription
            </DialogTitle>
            <DialogDescription>
              This user's subscription cannot be paused at this time.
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

            <div className="rounded-lg border border-orange-200 bg-orange-50 p-5">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-orange-800">Reasons subscription cannot be paused:</p>
                <ul className="text-sm text-orange-700 list-disc list-inside ml-2 space-y-1.5">
                  {user.plan === "trial" && <li>Trial subscriptions cannot be paused</li>}
                  {user.subscriptionStatus !== "active" && <li>Only active subscriptions can be paused</li>}
                </ul>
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
            <Pause className="h-5 w-5 text-orange-600" />
            Pause Subscription
          </DialogTitle>
          <DialogDescription>
            This will temporarily pause the user's subscription and billing cycle.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-5">
            <div className="space-y-3">
              <h4 className="font-semibold text-orange-800">What happens when you pause?</h4>
              <ul className="text-sm text-orange-700 list-disc list-inside ml-2 space-y-1.5">
                <li>User will retain access for their current billing period</li>
                <li>Automatic billing will stop after current period ends</li>
                <li>User can manually reactivate their subscription</li>
                <li>WhatsApp integration will remain active until period ends</li>
              </ul>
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
            <Label htmlFor="reason" className="text-sm font-semibold">Reason for pausing (optional)</Label>
            <Textarea
              id="reason"
              placeholder="e.g., Payment issues, user request, temporary suspension..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[100px] resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pauseSubscriptionMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="blue-primary"
            onClick={handlePause}
            disabled={pauseSubscriptionMutation.isPending}
          >
            {pauseSubscriptionMutation.isPending ? (
              "Pausing..."
            ) : (
              <>
                <Pause className="mr-2 h-4 w-4" />
                Pause Subscription
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}