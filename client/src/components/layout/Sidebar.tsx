import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useNotifications } from "@/hooks/use-notifications";
import { 
  Home, 
  User, 
  Users, 
  MessageCircle, 
  Heart, 
  LogOut,
  Sparkles,
  Bell,
  Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";

import logoImg from "@assets/image_1767565018492.png";

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();

  const navItems = [
    { href: "/home", label: "Vind je Tribe", icon: Users },
    { href: "/connections", label: "Weekly Talks", icon: Home },
    { href: "/events", label: "Events", icon: Calendar },
    { href: "/groups", label: "Groepen", icon: Sparkles },
    { href: "/messages", label: "Berichten", icon: MessageCircle },
    { href: "/profile", label: "Mijn Profiel", icon: User },
  ];

  if (!user) return null;

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-border/50 pb-safe md:hidden shadow-lg shadow-primary/10">
        <div className="flex justify-around items-center h-16 px-4">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className={cn(
              "flex flex-col items-center justify-center p-2 rounded-lg transition-colors relative",
              location === item.href 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-primary hover:bg-muted"
            )}>
              <item.icon className="w-6 h-6" />
              {item.label === "Berichten" && unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
              <span className="text-[10px] font-medium mt-1">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 h-screen fixed left-0 top-0 border-r border-border/60 bg-white/50 backdrop-blur-xl z-50">
        <div className="p-8 pb-4">
          <Link href="/" className="flex items-center gap-3 group cursor-pointer">
            <div className="w-12 h-12 rounded-xl overflow-hidden shadow-lg shadow-primary/20 group-hover:rotate-6 transition-transform">
              <img src={logoImg} alt="NestVibe Logo" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold font-display text-primary tracking-tight">NestVibe</h1>
          </Link>
        </div>

        <div className="px-4 py-6 flex-1 overflow-y-auto">
          <div className="space-y-1">
            <div className="flex items-center justify-between px-4 mb-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Menu</h3>
              {unreadCount > 0 && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary animate-pulse">
                  <Bell className="w-3 h-3" />
                  <span className="text-[10px] font-bold">{unreadCount}</span>
                </div>
              )}
            </div>
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={cn(
                "flex items-center justify-between gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                location === item.href 
                  ? "bg-primary text-white shadow-lg shadow-primary/20" 
                  : "text-muted-foreground hover:bg-primary/5 hover:text-primary"
              )}>
                <div className="flex items-center gap-3">
                  <item.icon className={cn(
                    "w-5 h-5 transition-transform group-hover:scale-110",
                    location === item.href ? "text-white" : "text-current"
                  )} />
                  <span className="font-medium">{item.label}</span>
                </div>
                {item.label === "Berichten" && unreadCount > 0 && location !== item.href && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                    {unreadCount}
                  </span>
                )}
              </Link>
            ))}
          </div>

          <div className="mt-8">
            <div className="bg-gradient-to-br from-rose-50 to-orange-50 rounded-2xl p-4 border border-rose-100">
              <div className="flex items-center gap-2 text-rose-600 mb-2">
                <Heart className="w-5 h-5 fill-rose-600" />
                <span className="font-semibold text-sm">Veilige Plek</span>
              </div>
              <p className="text-xs text-rose-800/70 leading-relaxed">
                Vergeet niet lief en ondersteunend te zijn. We groeien allemaal samen.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border/50">
          <button 
            onClick={() => logout()}
            className="flex items-center gap-3 w-full px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Uitloggen</span>
          </button>
        </div>
      </aside>
    </>
  );
}
