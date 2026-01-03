import { z } from "zod";
import { insertProfileSchema, insertConnectionSchema, insertMessageSchema, insertAnswerSchema, profiles, connections, messages, questions, answers, users } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  profiles: {
    me: {
      method: "GET" as const,
      path: "/api/profiles/me",
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: "PUT" as const,
      path: "/api/profiles/me",
      input: insertProfileSchema.partial(),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/profiles",
      input: z.object({
        age: z.string().optional(),
        location: z.string().optional(),
        phase: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect & { profile: typeof profiles.$inferSelect | null }>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/profiles/:userId",
      responses: {
        200: z.custom<typeof users.$inferSelect & { profile: typeof profiles.$inferSelect | null }>(),
        404: errorSchemas.notFound,
      },
    },
  },
  connections: {
    request: {
      method: "POST" as const,
      path: "/api/connections/request",
      input: insertConnectionSchema.extend({ receiverId: z.string() }),
      responses: {
        201: z.custom<typeof connections.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    respond: {
      method: "PATCH" as const,
      path: "/api/connections/:id/respond",
      input: z.object({ status: z.enum(["accepted", "rejected"]) }),
      responses: {
        200: z.custom<typeof connections.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/connections",
      responses: {
        200: z.array(z.custom<typeof connections.$inferSelect & { otherUser: typeof users.$inferSelect }>()),
      },
    },
  },
  messages: {
    send: {
      method: "POST" as const,
      path: "/api/messages",
      input: insertMessageSchema,
      responses: {
        201: z.custom<typeof messages.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/messages/:otherUserId",
      responses: {
        200: z.array(z.custom<typeof messages.$inferSelect>()),
      },
    },
  },
  questions: {
    current: {
      method: "GET" as const,
      path: "/api/questions/current",
      responses: {
        200: z.custom<typeof questions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/questions",
      responses: {
        200: z.array(z.custom<typeof questions.$inferSelect>()),
      },
    },
  },
  answers: {
    create: {
      method: "POST" as const,
      path: "/api/answers",
      input: insertAnswerSchema,
      responses: {
        201: z.custom<typeof answers.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/answers/:questionId",
      responses: {
        200: z.array(z.custom<typeof answers.$inferSelect & { user: typeof users.$inferSelect }>()),
      },
    },
  },
  notifications: {
    list: {
      method: "GET" as const,
      path: "/api/notifications",
      responses: {
        200: z.array(z.custom<typeof notifications.$inferSelect>()),
      },
    },
    markRead: {
      method: "PATCH" as const,
      path: "/api/notifications/:id/read",
      responses: {
        200: z.custom<typeof notifications.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    unreadCount: {
      method: "GET" as const,
      path: "/api/notifications/unread-count",
      responses: {
        200: z.object({ count: z.number() }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
