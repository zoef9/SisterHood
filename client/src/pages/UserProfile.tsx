import { Sidebar } from "@/components/layout/Sidebar";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { useRoute } from "wouter";
import { Loader2, MapPin, Calendar, Edit2, Check, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConnectModal } from "@/components/modals/ConnectModal";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProfileSchema } from "@shared/schema";
import { z } from "zod";

const profileSchema = insertProfileSchema.extend({
  bio: z.string().min(10, "Vertel ons wat meer over jezelf"),
  age: z.coerce.number().min(18, "Je moet 18+ zijn"),
  location: z.string().min(2, "Verplicht"),
  phase: z.string().min(1, "Selecteer een fase"),
});

type ProfileForm = z.infer<typeof profileSchema>;

const PHASES = ["Single", "Married", "Mommy", "Career-focused", "Studerend", "Burn-out", "Zoekende"];

export default function UserProfile() {
  const [, params] = useRoute("/profile/:id");
  const { user } = useAuth();
  const userId = params?.id || user?.id;
  
  const { getProfile } = useProfile();
  const { data: profileUser, isLoading } = getProfile(userId!);
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateProfile();
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: profileUser?.profile ? {
      bio: profileUser.profile.bio || "",
      age: profileUser.profile.age || 18,
      location: profileUser.profile.location || "",
      phase: profileUser.profile.phase || "",
      isWoman: true
    } : undefined
  });

  if (isLoading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  if (!profileUser) return <div>Gebruiker niet gevonden</div>;

  const profile = profileUser.profile;
  const isMe = user?.id === profileUser.id;

  const onUpdate = (data: ProfileForm) => {
    updateProfile(data, {
      onSuccess: () => setIsEditing(false)
    });
  };

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      
      <div className="h-64 bg-gradient-to-r from-rose-300 via-orange-200 to-rose-200 relative">
        <div className="absolute inset-0 bg-black/5" />
      </div>

      <main className="max-w-4xl mx-auto px-6 -mt-20 relative z-10 pb-20">
        <div className="flex flex-col md:flex-row items-end gap-6 mb-8">
          <Avatar className="w-40 h-40 border-4 border-white shadow-xl bg-white">
            <AvatarImage src={profileUser.profileImageUrl || undefined} />
            <AvatarFallback className="text-4xl bg-rose-50 text-rose-400">
              {profileUser.firstName?.[0]}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 pb-4">
            <h1 className="text-4xl font-display font-bold text-foreground">
              {profileUser.firstName} {profileUser.lastName}
            </h1>
            <div className="flex items-center gap-4 mt-2 text-muted-foreground">
              {profile?.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{profile.location}</span>
                </div>
              )}
              {profile?.age && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{profile.age} jaar oud</span>
                </div>
              )}
            </div>
          </div>

          {isMe ? (
            <div className="pb-4">
              <button 
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center gap-2 px-6 py-3 bg-white border border-border text-foreground rounded-xl font-bold shadow-sm hover:bg-muted transition-all"
              >
                {isEditing ? <><X className="w-4 h-4" /> Annuleren</> : <><Edit2 className="w-4 h-4" /> Profiel Bewerken</>}
              </button>
            </div>
          ) : (
            <div className="pb-4">
              <button 
                onClick={() => setIsConnectOpen(true)}
                className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              >
                Verbinden
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={form.handleSubmit(onUpdate)} className="space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-border">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground">Leeftijd</label>
                <input {...form.register("age")} type="number" className="w-full px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground">Locatie</label>
                <input {...form.register("location")} className="w-full px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all" />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-foreground">Levensfase</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PHASES.map((phase) => (
                  <label key={phase} className={`cursor-pointer p-3 rounded-xl border-2 text-center text-sm font-medium transition-all ${form.watch("phase") === phase ? "border-primary bg-primary/5 text-primary" : "border-muted text-muted-foreground"}`}>
                    <input type="radio" value={phase} {...form.register("phase")} className="hidden" />
                    {phase}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-foreground">Bio</label>
              <textarea {...form.register("bio")} className="w-full h-32 px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all resize-none" />
            </div>

            <button type="submit" disabled={isUpdating} className="w-full py-4 bg-primary text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
              {isUpdating ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Check className="w-5 h-5" /> Opslaan</>}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-8">
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-border">
                <h2 className="font-display font-bold text-xl mb-4 text-primary">Over Mij</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {profile?.bio || "Nog geen bio."}
                </p>
              </section>
            </div>
            <div className="space-y-6">
              <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100">
                <h3 className="font-bold text-rose-900 mb-2">Levensfase</h3>
                <div className="inline-block px-4 py-1 bg-white text-rose-600 rounded-full text-sm font-semibold shadow-sm">
                  {profile?.phase}
                </div>
              </div>
            </div>
          </div>
        )}

        <ConnectModal user={profileUser} isOpen={isConnectOpen} onClose={() => setIsConnectOpen(false)} />
      </main>
    </div>
  );
}
