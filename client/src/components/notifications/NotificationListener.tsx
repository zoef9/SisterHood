import { useEffect } from "react";
import { useNotifications } from "@/hooks/use-notifications";
import { useToast } from "@/hooks/use-toast";
import { Bell } from "lucide-react";

export function NotificationListener() {
  const { notifications, unreadCount } = useNotifications();
  const { toast } = useToast();

  useEffect(() => {
    if (notifications && notifications.length > 0) {
      const latest = notifications[0];
      // Only show toast for unread connection requests that are relatively new
      if (latest.type === "connection_request" && !latest.isRead) {
        const timeDiff = Date.now() - new Date(latest.createdAt!).getTime();
        if (timeDiff < 30000) { // Only show if it happened in last 30s
          toast({
            title: "New Connection Request",
            description: latest.content,
            action: (
              <Bell className="h-4 w-4 text-primary" />
            ),
          });
        }
      }
    }
  }, [unreadCount, notifications, toast]);

  return null;
}
