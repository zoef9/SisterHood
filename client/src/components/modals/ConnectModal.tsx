import { useState } from "react";
import { UserWithProfile } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useSendConnectionRequest } from "@/hooks/use-connections";
import { Loader2 } from "lucide-react";

interface ConnectModalProps {
  user: UserWithProfile | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ConnectModal({ user, isOpen, onClose }: ConnectModalProps) {
  const [message, setMessage] = useState("");
  const { mutate: sendRequest, isPending } = useSendConnectionRequest();

  const handleSend = () => {
    if (!user) return;
    sendRequest(
      { receiverId: user.id, message },
      { onSuccess: onClose }
    );
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-primary">
            Connect with {user.firstName}
          </DialogTitle>
          <DialogDescription>
            Send a friendly message to introduce yourself.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Hi ${user.firstName}, I noticed we're both in the ${user.profile?.phase} phase...`}
            className="w-full h-32 px-4 py-3 rounded-xl bg-muted/30 border-2 border-muted focus:border-primary focus:ring-0 resize-none transition-all placeholder:text-muted-foreground/60"
            autoFocus
          />
        </div>

        <DialogFooter className="gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={isPending}
            className="px-6 py-2 rounded-lg bg-primary text-white font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:transform-none transition-all flex items-center gap-2"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Send Request
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
