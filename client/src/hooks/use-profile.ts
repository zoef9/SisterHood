import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useAuth } from "./use-auth";
import { useToast } from "@/hooks/use-toast";
import type { InsertProfile } from "@shared/schema";

export function useProfile() {
  const { user } = useAuth();
  
  // Get current user's profile
  const { data: myProfile, isLoading: isLoadingMyProfile } = useQuery({
    queryKey: [api.profiles.me.path],
    queryFn: async () => {
      const res = await fetch(api.profiles.me.path);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch profile");
      return api.profiles.me.responses[200].parse(await res.json());
    },
    enabled: !!user,
  });

  // Get specific user profile
  const getProfile = (userId: string) => useQuery({
    queryKey: [api.profiles.get.path, userId],
    queryFn: async () => {
      const url = buildUrl(api.profiles.get.path, { userId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch user profile");
      return api.profiles.get.responses[200].parse(await res.json());
    },
    enabled: !!userId,
  });

  // List all profiles (feed)
  const useProfilesList = (filters?: { phase?: string, location?: string }) => useQuery({
    queryKey: [api.profiles.list.path, filters],
    queryFn: async () => {
      // Build query string
      const params = new URLSearchParams();
      if (filters?.phase) params.append("phase", filters.phase);
      if (filters?.location) params.append("location", filters.location);
      
      const url = `${api.profiles.list.path}?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch profiles");
      return api.profiles.list.responses[200].parse(await res.json());
    },
  });

  return {
    myProfile,
    isLoadingMyProfile,
    getProfile,
    useProfilesList,
  };
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: Partial<InsertProfile>) => {
      const res = await fetch(api.profiles.update.path, {
        method: api.profiles.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = await res.json();
          throw new Error(error.message);
        }
        throw new Error("Failed to update profile");
      }
      return api.profiles.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: "Profile Updated",
        description: "Your changes have been saved beautifully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
