import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { Notification } from "@shared/schema";

export function useNotifications() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: [api.notifications.list.path],
  });

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: [api.notifications.unreadCount.path],
    refetchInterval: 10000, // Poll every 10s for real-time-ish feel
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(buildUrl(api.notifications.markRead.path, { id }), {
        method: "PATCH",
      });
      if (!response.ok) throw new Error("Failed to mark notification as read");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notifications.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.notifications.unreadCount.path] });
    },
  });

  return {
    notifications,
    isLoading,
    unreadCount: unreadData?.count || 0,
    markRead: markReadMutation.mutate,
  };
}
