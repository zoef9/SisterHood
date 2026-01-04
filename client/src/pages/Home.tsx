import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useQuestions, useAnswers, useSubmitAnswer } from "@/hooks/use-questions";
import { Loader2, MessageCircle, Send, Plus } from "lucide-react";
import { Redirect, Link } from "wouter";
import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ProfileCard } from "@/components/ui/profile-card";
import { formatDistanceToNow } from "date-fns";

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { myProfile, useProfilesList, isLoadingMyProfile } = useProfile();
  const { currentQuestion, isLoading: qLoading } = useQuestions();
  
  if (authLoading || isLoadingMyProfile) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Redirect to="/" />;
  if (!myProfile) return <Redirect to="/setup-profile" />;

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64">
      <Sidebar />
      <main className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        
        {/* Header */}
        <header className="mb-12">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">
            Welkom terug, {user.firstName}
          </h1>
          <p className="text-muted-foreground">
            Je bent in de <span className="font-semibold text-primary">{myProfile.phase}</span> fase. Dit is er gaande.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Feed Area */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Weekly Question Section */}
            <section className="bg-white rounded-3xl p-8 border border-border shadow-lg shadow-primary/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                <MessageCircle className="w-48 h-48" />
              </div>
              
              <div className="relative z-10">
                <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-600 text-xs font-bold uppercase tracking-wider mb-4">
                  Weekly Talks
                </span>
                
                {qLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                ) : currentQuestion ? (
                  <>
                    <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-6 leading-tight">
                      "{currentQuestion.content}"
                    </h2>
                    <AnswerSection questionId={currentQuestion.id} />
                  </>
                ) : (
                  <p className="text-muted-foreground italic">Nog geen vraag voor deze week.</p>
                )}
              </div>
            </section>

            {/* Suggested Connections */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-display font-bold">Aanbevolen voor Jou</h3>
                <Link href="/connections" className="text-sm font-medium text-primary hover:underline">
                  Bekijk Alles
                </Link>
              </div>
              <SuggestedProfiles userPhase={myProfile.phase || ""} />
            </section>

          </div>

          {/* Right Sidebar - Stats/Info */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-primary to-rose-400 rounded-3xl p-6 text-white shadow-xl shadow-primary/20">
              <h3 className="font-display font-bold text-2xl mb-2">Jouw Tribe</h3>
              <p className="text-white/80 text-sm mb-6">
                Verbinden met anderen in dezelfde fase kan stress verminderen en welzijn verbeteren.
              </p>
              <Link href="/connections">
                <button className="w-full py-3 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-semibold transition-all">
                  Vind Connecties
                </button>
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-border">
              <h3 className="font-display font-bold text-lg mb-4">Community Richtlijnen</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <span className="text-primary">•</span> Wees lief en ondersteunend
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">•</span> Zorg voor elkaar
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">•</span> Geen oordeel zone
                </li>
              </ul>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

function AnswerSection({ questionId }: { questionId: number }) {
  const { data: answers } = useAnswers(questionId);
  const { mutate: submitAnswer, isPending } = useSubmitAnswer();
  const [content, setContent] = useState("");

  const handleSubmit = () => {
    if (!content.trim()) return;
    submitAnswer({ questionId, content }, {
      onSuccess: () => setContent("")
    });
  };

  return (
    <div className="space-y-6">
      {/* Input */}
      <div className="flex gap-3">
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Deel je gedachten..."
          className="flex-1 bg-muted/30 border-2 border-transparent focus:border-primary/20 focus:bg-white rounded-xl px-4 py-3 outline-none transition-all placeholder:text-muted-foreground/50"
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        />
        <button
          onClick={handleSubmit}
          disabled={isPending || !content.trim()}
          className="bg-primary text-white p-3 rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-primary/20"
        >
          {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>

      {/* Answers List */}
      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {answers?.map((answer) => (
          <div key={answer.id} className="bg-muted/30 rounded-xl p-4 flex gap-4">
            <Avatar className="w-10 h-10 border border-white shadow-sm">
              <AvatarImage src={answer.user.profileImageUrl || undefined} />
              <AvatarFallback className="text-xs bg-white text-muted-foreground">
                {answer.user.firstName?.[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-sm text-foreground">
                  {answer.user.firstName} {answer.user.lastName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(answer.createdAt || Date.now()), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed">
                {answer.content}
              </p>
            </div>
          </div>
        ))}
        {answers?.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-4">
            Wees de eerste om je ervaring te delen!
          </p>
        )}
      </div>
    </div>
  );
}

function SuggestedProfiles({ userPhase }: { userPhase: string }) {
  const { useProfilesList } = useProfile();
  const { data: profiles, isLoading } = useProfilesList({ phase: userPhase });

  if (isLoading) return <div className="h-40 flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>;

  // Filter out current user is handled by backend usually, but for mock safe-guard:
  const suggested = profiles?.slice(0, 3) || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {suggested.map((user) => (
        <ProfileCard 
          key={user.id} 
          user={user} 
          variant="compact"
          onAction={() => window.location.href = `/profile/${user.id}`}
          actionLabel="Bekijk"
        />
      ))}
      {suggested.length === 0 && (
        <div className="col-span-full p-8 text-center bg-white rounded-2xl border border-dashed border-border">
          <p className="text-muted-foreground">Nog geen suggesties. Nodig je vrienden uit!</p>
        </div>
      )}
    </div>
  );
}
