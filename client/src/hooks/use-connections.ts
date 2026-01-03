import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useConnections() {
  const { data: connections, isLoading } = useQuery({
    queryKey: [api.connections.list.path],
    queryFn: async () => {
      const res = await fetch(api.connections.list.path);
      if (!res.ok) throw new Error("Failed to fetch connections");
      return api.connections.list.responses[200].parse(await res.json());
    },
  });

  return { connections, isLoading };
}

export function useSendConnectionRequest() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ receiverId, message }: { receiverId: string; message?: string }) => {
      const res = await fetch(api.connections.request.path, {
        method: api.connections.request.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId, message }),
      });
      if (!res.ok) throw new Error("Failed to send request");
      return api.connections.request.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.connections.list.path] });
      toast({
        title: "Request Sent",
        description: "Your connection request is on its way!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Could not send request. Please try again.",
        variant: "destructive",
      });
    }
  });
}

export function useRespondConnection() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "accepted" | "rejected" }) => {
      const url = buildUrl(api.connections.respond.path, { id });
      const res = await fetch(url, {
        method: api.connections.respond.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to respond to request");
      return api.connections.respond.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.connections.list.path] });
      toast({
        title: variables.status === "accepted" ? "Connected!" : "Request Ignored",
        description: variables.status === "accepted" 
          ? "You can now message each other." 
          : "The request has been removed.",
      });
    },
  });
}
