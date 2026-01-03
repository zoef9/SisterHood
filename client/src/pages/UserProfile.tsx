import { Sidebar } from "@/components/layout/Sidebar";
import { useProfile } from "@/hooks/use-profile";
import { useRoute } from "wouter";
import { Loader2, MapPin, Calendar } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConnectModal } from "@/components/modals/ConnectModal";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";

export default function UserProfile() {
  const [, params] = useRoute("/profile/:id");
  const { user } = useAuth();
  const userId = params?.id || user?.id; // If no param, show my profile
  
  const { getProfile } = useProfile();
  const { data: profileUser, isLoading } = getProfile(userId!);
  const [isConnectOpen, setIsConnectOpen] = useState(false);

  if (isLoading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  if (!profileUser) return <div>User not found</div>;

  const profile = profileUser.profile;
  const isMe = user?.id === profileUser.id;

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      
      {/* Cover Image */}
      <div className="h-64 bg-gradient-to-r from-rose-300 via-orange-200 to-rose-200 relative">
        <div className="absolute inset-0 bg-black/5" />
      </div>

      <main className="max-w-4xl mx-auto px-6 -mt-20 relative z-10 pb-20">
        
        {/* Profile Header */}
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
                  <span>{profile.age} years old</span>
                </div>
              )}
            </div>
          </div>

          {!isMe && (
            <div className="pb-4">
              <button 
                onClick={() => setIsConnectOpen(true)}
                className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              >
                Connect
              </button>
            </div>
          )}
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main Info */}
          <div className="md:col-span-2 space-y-8">
            <section className="bg-white p-8 rounded-3xl shadow-sm border border-border">
              <h2 className="font-display font-bold text-xl mb-4 text-primary">About Me</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {profile?.bio || "No bio yet."}
              </p>
            </section>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
            <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100">
              <h3 className="font-bold text-rose-900 mb-2">Life Phase</h3>
              <div className="inline-block px-4 py-1 bg-white text-rose-600 rounded-full text-sm font-semibold shadow-sm">
                {profile?.phase}
              </div>
            </div>
          </div>
        </div>

        <ConnectModal 
          user={profileUser} 
          isOpen={isConnectOpen} 
          onClose={() => setIsConnectOpen(false)} 
        />
      </main>
    </div>
  );
}
