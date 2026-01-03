import { UserWithProfile } from "@shared/schema";
import { MapPin, ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ProfileCardProps {
  user: UserWithProfile;
  onAction?: () => void;
  actionLabel?: string;
  variant?: "default" | "compact";
}

export function ProfileCard({ user, onAction, actionLabel = "Connect", variant = "default" }: ProfileCardProps) {
  const profile = user.profile;
  if (!profile) return null;

  const initials = (user.firstName?.[0] || "") + (user.lastName?.[0] || "");

  if (variant === "compact") {
    return (
      <div className="bg-white rounded-xl p-4 border border-border shadow-sm hover:shadow-md transition-all flex items-center gap-4">
        <Avatar className="w-12 h-12 border-2 border-white shadow-sm">
          <AvatarImage src={user.profileImageUrl || undefined} />
          <AvatarFallback className="bg-rose-50 text-rose-500 font-semibold">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-foreground truncate">
            {user.firstName} {user.lastName}
          </h4>
          <p className="text-sm text-muted-foreground truncate">{profile.phase}</p>
        </div>
        {onAction && (
          <button
            onClick={onAction}
            className="p-2 rounded-full hover:bg-muted text-primary transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="group relative bg-white rounded-3xl overflow-hidden border border-border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
      <div className="h-32 bg-gradient-to-r from-rose-200 to-orange-100 relative">
        <div className="absolute inset-0 bg-white/20" />
      </div>
      
      <div className="px-6 pb-6 relative">
        <div className="flex justify-between items-end -mt-12 mb-4">
          <Avatar className="w-24 h-24 border-4 border-white shadow-lg bg-white">
            <AvatarImage src={user.profileImageUrl || undefined} />
            <AvatarFallback className="bg-rose-50 text-rose-500 text-2xl font-display font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          
          <div className="bg-rose-50 text-rose-600 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            {profile.phase}
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-foreground font-display">
            {user.firstName} {user.lastName}, <span className="text-muted-foreground font-body font-normal text-lg">{profile.age}</span>
          </h3>
          
          {profile.location && (
            <div className="flex items-center gap-1.5 text-muted-foreground mt-1 mb-4 text-sm">
              <MapPin className="w-4 h-4" />
              <span>{profile.location}</span>
            </div>
          )}

          <p className="text-muted-foreground text-sm line-clamp-3 mb-6 leading-relaxed">
            {profile.bio || "No bio yet."}
          </p>

          {onAction && (
            <button
              onClick={onAction}
              className="w-full py-3 rounded-xl font-semibold bg-white border-2 border-primary/20 text-primary hover:bg-primary hover:text-white hover:border-primary transition-all duration-200 shadow-sm hover:shadow-lg hover:shadow-primary/20"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
