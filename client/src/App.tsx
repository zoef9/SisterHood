import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NotificationListener } from "@/components/notifications/NotificationListener";
import Landing from "@/pages/Landing";
import Home from "@/pages/Home";
import SetupProfile from "@/pages/SetupProfile";
import Connections from "@/pages/Connections";
import Messages from "@/pages/Messages";
import UserProfile from "@/pages/UserProfile";
import Events from "@/pages/Events";
import Groups from "@/pages/Groups";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/home" component={Connections} />
      <Route path="/setup-profile" component={SetupProfile} />
      <Route path="/connections" component={Home} />
      <Route path="/events" component={Events} />
      <Route path="/groups" component={Groups} />
      <Route path="/messages" component={Messages} />
      <Route path="/profile" component={UserProfile} />
      <Route path="/profile/:id" component={UserProfile} />
      <Route component={NotFound} />
    </Switch>
  );
}

// Redirect logic to send logged-in users to /home is handled inside Landing.tsx
// But typically apps direct "/" to home if auth.
// In this specific flow: 
// Landing (public) -> /home (protected)

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <NotificationListener />
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
