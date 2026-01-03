import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useQuestions() {
  // Get current weekly question
  const { data: currentQuestion, isLoading } = useQuery({
    queryKey: [api.questions.current.path],
    queryFn: async () => {
      const res = await fetch(api.questions.current.path);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch question");
      return api.questions.current.responses[200].parse(await res.json());
    },
  });

  return { currentQuestion, isLoading };
}

export function useAnswers(questionId: number | undefined) {
  return useQuery({
    queryKey: [api.answers.list.path, questionId],
    queryFn: async () => {
      if (!questionId) return [];
      const url = buildUrl(api.answers.list.path, { questionId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch answers");
      return api.answers.list.responses[200].parse(await res.json());
    },
    enabled: !!questionId,
  });
}

export function useSubmitAnswer() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ questionId, content }: { questionId: number; content: string }) => {
      const res = await fetch(api.answers.create.path, {
        method: api.answers.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, content }),
      });
      if (!res.ok) throw new Error("Failed to submit answer");
      return api.answers.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: [api.answers.list.path, vars.questionId] });
      toast({
        title: "Answer Shared",
        description: "Thank you for contributing to the conversation.",
      });
    },
  });
}
