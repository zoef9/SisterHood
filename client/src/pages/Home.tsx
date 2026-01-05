import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { Loader2, Users, Filter, Search } from "lucide-react";
import { Redirect } from "wouter";
import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { ProfileCard } from "@/components/ui/profile-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConnectModal } from "@/components/modals/ConnectModal";
import type { UserWithProfile } from "@shared/schema";

const phases = ["Single", "Getrouwd", "Mama", "Carriere", "Zoekende"];

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { myProfile, useProfilesList, isLoadingMyProfile } = useProfile();
  const [selectedPhase, setSelectedPhase] = useState<string>("");
  const [searchLocation, setSearchLocation] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithProfile | null>(null);
  
  const { data: profiles, isLoading: profilesLoading } = useProfilesList({ 
    phase: selectedPhase || undefined 
  });

  if (authLoading || isLoadingMyProfile) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Redirect to="/" />;
  if (!myProfile) return <Redirect to="/setup-profile" />;

  const filteredProfiles = profiles?.filter(p => {
    if (searchLocation && p.profile?.location) {
      return p.profile.location.toLowerCase().includes(searchLocation.toLowerCase());
    }
    return true;
  }) || [];

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      <main className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        
        <header className="mb-8">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">
            Vind je Tribe
          </h1>
          <p className="text-muted-foreground">
            Ontdek en verbind met vrouwen in dezelfde levensfase.
          </p>
        </header>

        <div className="bg-white rounded-2xl p-4 mb-8 border border-border shadow-sm">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Zoek op locatie..."
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="pl-10"
                data-testid="input-search-location"
              />
            </div>
            <Select value={selectedPhase || "all"} onValueChange={(v) => setSelectedPhase(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full md:w-[200px]" data-testid="select-phase-filter">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Alle Fasen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle Fasen</SelectItem>
                {phases.map((phase) => (
                  <SelectItem key={phase} value={phase}>{phase}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(selectedPhase || searchLocation) && (
              <Button 
                variant="outline" 
                onClick={() => { setSelectedPhase(""); setSearchLocation(""); }}
                data-testid="button-clear-filters"
              >
                Wis filters
              </Button>
            )}
          </div>
        </div>

        {profilesLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredProfiles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProfiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                user={profile}
                variant="default"
                onAction={() => setSelectedUser(profile)}
                actionLabel="Connecten"
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Users className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-display font-bold text-foreground mb-2">
              Geen profielen gevonden
            </h3>
            <p className="text-muted-foreground">
              Probeer een andere filter of nodig je vrienden uit!
            </p>
          </div>
        )}

        <ConnectModal
          user={selectedUser}
          isOpen={!!selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      </main>
    </div>
  );
}
