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
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, MapPin, Users, Plus, Loader2, Video } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Event, User } from "@shared/schema";

const createEventSchema = z.object({
  title: z.string().min(3, "Titel moet minimaal 3 tekens bevatten"),
  description: z.string().min(10, "Beschrijving moet minimaal 10 tekens bevatten"),
  location: z.string().min(2, "Locatie is verplicht"),
  date: z.string().min(1, "Datum is verplicht"),
  type: z.enum(["meetup", "workshop"]),
  isOnline: z.boolean().default(false),
});

type CreateEventForm = z.infer<typeof createEventSchema>;

export default function Events() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: events, isLoading } = useQuery<(Event & { creator: User; rsvpCount: number })[]>({
    queryKey: ["/api/events"],
  });

  const { data: myRsvps } = useQuery<number[]>({
    queryKey: ["/api/events/my-rsvps"],
  });

  const form = useForm<CreateEventForm>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: "",
      description: "",
      location: "",
      date: "",
      type: "meetup",
      isOnline: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateEventForm) => {
      return apiRequest("POST", "/api/events", {
        ...data,
        date: new Date(data.date).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setIsCreateOpen(false);
      form.reset();
    },
  });

  const rsvpMutation = useMutation({
    mutationFn: async (eventId: number) => {
      return apiRequest("POST", `/api/events/${eventId}/rsvp`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/my-rsvps"] });
    },
  });

  const unrsvpMutation = useMutation({
    mutationFn: async (eventId: number) => {
      return apiRequest("DELETE", `/api/events/${eventId}/rsvp`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/my-rsvps"] });
    },
  });

  const handleRsvp = (eventId: number) => {
    if (myRsvps?.includes(eventId)) {
      unrsvpMutation.mutate(eventId);
    } else {
      rsvpMutation.mutate(eventId);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      <main className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Events</h1>
            <p className="text-muted-foreground mt-2">Ontmoet andere vrouwen online of in het echt.</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-event">
                <Plus className="w-4 h-4 mr-2" />
                Nieuw Event
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Nieuw Event Aanmaken</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Titel</FormLabel>
                        <FormControl>
                          <Input data-testid="input-event-title" placeholder="Koffie meetup in Amsterdam" {...field} />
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
                        <FormLabel>Beschrijving</FormLabel>
                        <FormControl>
                          <Textarea data-testid="input-event-description" placeholder="Vertel meer over het event..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-event-type">
                              <SelectValue placeholder="Kies type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="meetup">Meetup</SelectItem>
                            <SelectItem value="workshop">Workshop</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="isOnline"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel>Online Event</FormLabel>
                        </div>
                        <FormControl>
                          <Switch data-testid="switch-event-online" checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{form.watch("isOnline") ? "Link" : "Locatie"}</FormLabel>
                        <FormControl>
                          <Input data-testid="input-event-location" placeholder={form.watch("isOnline") ? "Zoom link" : "Amsterdam"} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Datum en Tijd</FormLabel>
                        <FormControl>
                          <Input data-testid="input-event-date" type="datetime-local" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-event">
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
        ) : events?.length === 0 ? (
          <div className="text-center py-20">
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Nog geen events</h2>
            <p className="text-muted-foreground">Wees de eerste die een event organiseert!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events?.map((event) => {
              const isRsvped = myRsvps?.includes(event.id);
              const eventDate = new Date(event.date);
              const isPast = eventDate < new Date();

              return (
                <Card key={event.id} className={isPast ? "opacity-60" : ""} data-testid={`card-event-${event.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg">{event.title}</CardTitle>
                      <Badge variant={event.type === "workshop" ? "default" : "secondary"}>
                        {event.type === "workshop" ? "Workshop" : "Meetup"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="w-4 h-4 text-primary" />
                      <span>{format(eventDate, "EEEE d MMMM 'om' HH:mm", { locale: nl })}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      {event.isOnline ? (
                        <Video className="w-4 h-4 text-primary" />
                      ) : (
                        <MapPin className="w-4 h-4 text-primary" />
                      )}
                      <span>{event.isOnline ? "Online" : event.location}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="w-4 h-4 text-primary" />
                      <span>{event.rsvpCount} {event.rsvpCount === 1 ? "deelnemer" : "deelnemers"}</span>
                    </div>

                    <div className="pt-2">
                      <Button
                        variant={isRsvped ? "outline" : "default"}
                        className="w-full"
                        disabled={isPast || rsvpMutation.isPending || unrsvpMutation.isPending}
                        onClick={() => handleRsvp(event.id)}
                        data-testid={`button-rsvp-${event.id}`}
                      >
                        {isPast ? "Afgelopen" : isRsvped ? "Afmelden" : "Aanmelden"}
                      </Button>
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
