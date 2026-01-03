import { useForm } from "react-hook-form";
import { useUpdateProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProfileSchema } from "@shared/schema";
import { z } from "zod";
import { Loader2, Sparkles } from "lucide-react";
import { Redirect } from "wouter";

// Extend schema to ensure fields are required for setup
const setupSchema = insertProfileSchema.extend({
  bio: z.string().min(10, "Tell us a bit more about yourself"),
  age: z.coerce.number().min(18, "Must be 18+"),
  location: z.string().min(2, "Required"),
  phase: z.string().min(1, "Please select a phase"),
});

type SetupForm = z.infer<typeof setupSchema>;

const PHASES = [
  "Woman without children",
  "Trying to Conceive",
  "Pregnancy",
  "New Mom (0-1 year)",
  "Toddler Mom (1-3 years)",
  "School Age Mom",
  "Career & Balance",
  "Empty Nest",
  "Menopause",
  "Wellness Journey"
];

export default function SetupProfile() {
  const { user, isLoading: authLoading } = useAuth();
  const { mutate: updateProfile, isPending } = useUpdateProfile();
  
  const form = useForm<SetupForm>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      bio: "",
      location: "",
      isWoman: true,
    }
  });

  if (authLoading) return null;
  if (!user) return <Redirect to="/" />;

  const onSubmit = (data: SetupForm) => {
    updateProfile(data, {
      onSuccess: () => {
        window.location.href = "/";
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#FDF8F6] flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-rose-900/5 p-8 md:p-12 border border-white">
        
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 text-primary">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-3">
            Let's get you settled in
          </h1>
          <p className="text-muted-foreground">
            Help us find the right community for you by sharing a little about where you are in life.
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-foreground">Your Age</label>
              <input
                {...form.register("age")}
                type="number"
                className="w-full px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all"
                placeholder="e.g. 28"
              />
              {form.formState.errors.age && (
                <p className="text-xs text-destructive">{form.formState.errors.age.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-foreground">Location</label>
              <input
                {...form.register("location")}
                className="w-full px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all"
                placeholder="City, Country"
              />
              {form.formState.errors.location && (
                <p className="text-xs text-destructive">{form.formState.errors.location.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-bold text-foreground">Which phase describes you best?</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {PHASES.map((phase) => (
                <label 
                  key={phase} 
                  className={`
                    cursor-pointer p-4 rounded-xl border-2 text-center text-sm font-medium transition-all
                    ${form.watch("phase") === phase 
                      ? "border-primary bg-primary/5 text-primary shadow-sm" 
                      : "border-muted bg-white text-muted-foreground hover:border-primary/30"
                    }
                  `}
                >
                  <input 
                    type="radio" 
                    value={phase} 
                    {...form.register("phase")} 
                    className="hidden" 
                  />
                  {phase}
                </label>
              ))}
            </div>
            {form.formState.errors.phase && (
              <p className="text-xs text-destructive">{form.formState.errors.phase.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground">Bio</label>
            <textarea
              {...form.register("bio")}
              className="w-full h-32 px-4 py-3 rounded-xl bg-muted/30 border-2 border-transparent focus:bg-white focus:border-primary/50 outline-none transition-all resize-none"
              placeholder="Tell us about yourself, your hobbies, or what you're looking for in a friend..."
            />
            {form.formState.errors.bio && (
              <p className="text-xs text-destructive">{form.formState.errors.bio.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:transform-none"
          >
            {isPending ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : "Complete Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
