import { useEffect } from "react";
import { useNotifications } from "@/hooks/use-notifications";
import { useToast } from "@/hooks/use-toast";
import { Bell } from "lucide-react";

export function NotificationListener() {
  const { notifications, unreadCount, markRead } = useNotifications();
  const { toast } = useToast();

  useEffect(() => {
    if (notifications && notifications.length > 0) {
      const latest = notifications[0];
      // Only show toast for unread connection requests
      if (latest.type === "connection_request" && !latest.isRead) {
        toast({
          title: "Nieuw connectieverzoek",
          description: "Iemand wil met je verbinden!",
          action: (
            <Bell className="h-4 w-4 text-primary" />
          ),
        });
        // Mark as read immediately after showing popup to avoid duplicates
        markRead(latest.id);
      }
    }
  }, [unreadCount, notifications, toast, markRead]);

  return null;
}
