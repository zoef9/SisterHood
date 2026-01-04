import { useAuth } from "@/hooks/use-auth";
import { Loader2, ArrowRight } from "lucide-react";
import { Redirect } from "wouter";

export default function Landing() {
  const { isLoading, user } = useAuth();

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-rose-50">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  // If user is already logged in, redirect to home
  if (user) {
    return <Redirect to="/home" />;
  }

  return (
    <div className="min-h-screen bg-[#FDF8F6] relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-rose-200/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-orange-100/40 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />

      <main className="container mx-auto px-6 relative z-10 flex flex-col items-center justify-center min-h-screen text-center">
        
        {/* Logo */}
        <div className="mb-12">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-rose-400 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-primary/20 mb-6 rotate-3">
            <span className="text-3xl text-white font-display font-bold">N</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-display font-bold text-foreground tracking-tight mb-6">
            NestVibe
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto font-light leading-relaxed">
            Vind je Tribe. Een veilige, warme plek voor vrouwen om te verbinden, elkaar te steunen en te groeien door elke fase van het leven.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 max-w-4xl mx-auto">
          {[
            { title: "Vind je Tribe", desc: "Verbind met vrouwen in jouw levensfase" },
            { title: "Deel & Groei", desc: "Wekelijkse betekenisvolle gesprekken" },
            { title: "Veilige Plek", desc: "Geverifieerde community voor echte connecties" },
          ].map((feature, i) => (
            <div key={i} className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/50 shadow-lg shadow-rose-900/5">
              <h3 className="font-display text-xl font-bold text-primary mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={handleLogin}
          className="group relative px-8 py-4 bg-primary text-white rounded-full text-lg font-semibold shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 flex items-center gap-3"
        >
          Word Lid van onze Community
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
        
        <p className="mt-8 text-sm text-muted-foreground/80">
          Al lid? <button onClick={handleLogin} className="text-primary hover:underline font-medium">Inloggen</button>
        </p>

      </main>
    </div>
  );
}
