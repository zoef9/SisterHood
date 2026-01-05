import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, Plus, Loader2, MessageCircle, Send, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { Group, GroupMessage, GroupMember, User } from "@shared/schema";

const createGroupSchema = z.object({
  name: z.string().min(3, "Naam moet minimaal 3 tekens bevatten"),
  description: z.string().optional(),
  phase: z.string().optional(),
});

type CreateGroupForm = z.infer<typeof createGroupSchema>;

const PHASES = ["Single", "Married", "Mommy", "Career-focused", "Studerend", "Burn-out", "Zoekende"];

export default function Groups() {
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [messageInput, setMessageInput] = useState("");

  const { data: groups, isLoading } = useQuery<(Group & { creator: User; memberCount: number })[]>({
    queryKey: ["/api/groups"],
  });

  const { data: myGroups } = useQuery<number[]>({
    queryKey: ["/api/groups/my-groups"],
  });

  const { data: selectedGroup } = useQuery<Group & { creator: User; members: (GroupMember & { user: User })[] }>({
    queryKey: ["/api/groups", selectedGroupId],
    enabled: !!selectedGroupId,
  });

  const { data: groupMessages, refetch: refetchMessages } = useQuery<(GroupMessage & { user: User })[]>({
    queryKey: ["/api/groups", selectedGroupId, "messages"],
    enabled: !!selectedGroupId && !!myGroups?.includes(selectedGroupId),
  });

  const form = useForm<CreateGroupForm>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: "",
      description: "",
      phase: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateGroupForm) => {
      return apiRequest("POST", "/api/groups", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups/my-groups"] });
      setIsCreateOpen(false);
      form.reset();
    },
  });

  const joinMutation = useMutation({
    mutationFn: async (groupId: number) => {
      return apiRequest("POST", `/api/groups/${groupId}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups/my-groups"] });
      if (selectedGroupId) {
        queryClient.invalidateQueries({ queryKey: ["/api/groups", selectedGroupId] });
      }
    },
  });

  const leaveMutation = useMutation({
    mutationFn: async (groupId: number) => {
      return apiRequest("DELETE", `/api/groups/${groupId}/leave`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups/my-groups"] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ groupId, content }: { groupId: number; content: string }) => {
      return apiRequest("POST", `/api/groups/${groupId}/messages`, { content });
    },
    onSuccess: () => {
      setMessageInput("");
      refetchMessages();
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId || !messageInput.trim()) return;
    sendMessageMutation.mutate({ groupId: selectedGroupId, content: messageInput.trim() });
  };

  const isMember = selectedGroupId ? myGroups?.includes(selectedGroupId) : false;

  if (selectedGroupId && selectedGroup) {
    return (
      <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
        <Sidebar />
        <main className="h-screen flex flex-col">
          <header className="px-4 py-4 border-b bg-white/80 backdrop-blur flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSelectedGroupId(null)} data-testid="button-back-groups">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-lg font-semibold">{selectedGroup.name}</h1>
              <p className="text-sm text-muted-foreground">{selectedGroup.members.length} leden</p>
            </div>
            {isMember ? (
              <Button variant="outline" size="sm" onClick={() => leaveMutation.mutate(selectedGroupId)} data-testid="button-leave-group">
                Verlaten
              </Button>
            ) : (
              <Button size="sm" onClick={() => joinMutation.mutate(selectedGroupId)} data-testid="button-join-group">
                Word Lid
              </Button>
            )}
          </header>

          {isMember ? (
            <>
              <ScrollArea className="flex-1 px-4 py-4">
                <div className="max-w-2xl mx-auto space-y-4">
                  {groupMessages?.length === 0 ? (
                    <div className="text-center py-10">
                      <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">Begin het gesprek!</p>
                    </div>
                  ) : (
                    groupMessages?.map((msg) => {
                      const isOwn = msg.userId === user?.id;
                      return (
                        <div key={msg.id} className={`flex gap-3 ${isOwn ? "flex-row-reverse" : ""}`} data-testid={`message-${msg.id}`}>
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={msg.user.profileImageUrl || undefined} />
                            <AvatarFallback>{msg.user.firstName?.[0] || "?"}</AvatarFallback>
                          </Avatar>
                          <div className={`max-w-[70%] ${isOwn ? "text-right" : ""}`}>
                            <div className={`rounded-2xl px-4 py-2 ${isOwn ? "bg-primary text-white" : "bg-white border"}`}>
                              <p className="text-sm">{msg.content}</p>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {!isOwn && <span className="font-medium">{msg.user.firstName} - </span>}
                              {format(new Date(msg.createdAt!), "HH:mm", { locale: nl })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>

              <form onSubmit={handleSendMessage} className="p-4 border-t bg-white">
                <div className="max-w-2xl mx-auto flex gap-2">
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Typ een bericht..."
                    className="flex-1"
                    data-testid="input-group-message"
                  />
                  <Button type="submit" size="icon" disabled={!messageInput.trim() || sendMessageMutation.isPending} data-testid="button-send-message">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Word lid om berichten te zien</h2>
                <p className="text-muted-foreground mb-4">{selectedGroup.description}</p>
                <Button onClick={() => joinMutation.mutate(selectedGroupId)} data-testid="button-join-group-main">
                  Word Lid
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      <main className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Groepen</h1>
            <p className="text-muted-foreground mt-2">Vind of creeer een community voor jouw levensfase.</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-group">
                <Plus className="w-4 h-4 mr-2" />
                Nieuwe Groep
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Nieuwe Groep Aanmaken</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Groepsnaam</FormLabel>
                        <FormControl>
                          <Input data-testid="input-group-name" placeholder="Moeders in Amsterdam" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Beschrijving (optioneel)</FormLabel>
                        <FormControl>
                          <Textarea data-testid="input-group-description" placeholder="Waar gaat de groep over..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phase"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Levensfase (optioneel)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-group-phase">
                              <SelectValue placeholder="Kies een fase" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PHASES.map((phase) => (
                              <SelectItem key={phase} value={phase}>{phase}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-group">
                    {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aanmaken"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin w-8 h-8 text-primary" />
          </div>
        ) : groups?.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Nog geen groepen</h2>
            <p className="text-muted-foreground">Wees de eerste die een groep start!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups?.map((group) => {
              const isMember = myGroups?.includes(group.id);

              return (
                <Card key={group.id} className="hover-elevate cursor-pointer" onClick={() => setSelectedGroupId(group.id)} data-testid={`card-group-${group.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      {group.phase && <Badge variant="secondary">{group.phase}</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {group.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{group.description}</p>
                    )}
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="w-4 h-4 text-primary" />
                      <span>{group.memberCount} {group.memberCount === 1 ? "lid" : "leden"}</span>
                    </div>

                    <div className="pt-2">
                      {isMember ? (
                        <Badge variant="outline" className="w-full justify-center py-1">Lid</Badge>
                      ) : (
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            joinMutation.mutate(group.id);
                          }}
                          disabled={joinMutation.isPending}
                          data-testid={`button-join-${group.id}`}
                        >
                          Word Lid
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
