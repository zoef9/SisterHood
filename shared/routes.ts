import { z } from "zod";
import { insertProfileSchema, insertConnectionSchema, insertMessageSchema, insertAnswerSchema, insertEventSchema, insertGroupSchema, profiles, connections, messages, questions, answers, users, notifications, events, eventRsvps, groups, groupMembers, groupMessages } from "./schema";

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
  events: {
    list: {
      method: "GET" as const,
      path: "/api/events",
      responses: {
        200: z.array(z.custom<typeof events.$inferSelect & { creator: typeof users.$inferSelect; rsvpCount: number }>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/events/:id",
      responses: {
        200: z.custom<typeof events.$inferSelect & { creator: typeof users.$inferSelect; rsvps: (typeof eventRsvps.$inferSelect & { user: typeof users.$inferSelect })[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/events",
      input: insertEventSchema,
      responses: {
        201: z.custom<typeof events.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    rsvp: {
      method: "POST" as const,
      path: "/api/events/:id/rsvp",
      responses: {
        201: z.custom<typeof eventRsvps.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    unrsvp: {
      method: "DELETE" as const,
      path: "/api/events/:id/rsvp",
      responses: {
        204: z.undefined(),
      },
    },
    myRsvps: {
      method: "GET" as const,
      path: "/api/events/my-rsvps",
      responses: {
        200: z.array(z.number()),
      },
    },
  },
  groups: {
    list: {
      method: "GET" as const,
      path: "/api/groups",
      responses: {
        200: z.array(z.custom<typeof groups.$inferSelect & { creator: typeof users.$inferSelect; memberCount: number }>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/groups/:id",
      responses: {
        200: z.custom<typeof groups.$inferSelect & { creator: typeof users.$inferSelect; members: (typeof groupMembers.$inferSelect & { user: typeof users.$inferSelect })[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/groups",
      input: insertGroupSchema,
      responses: {
        201: z.custom<typeof groups.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    join: {
      method: "POST" as const,
      path: "/api/groups/:id/join",
      responses: {
        201: z.custom<typeof groupMembers.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    leave: {
      method: "DELETE" as const,
      path: "/api/groups/:id/leave",
      responses: {
        204: z.undefined(),
      },
    },
    messages: {
      method: "GET" as const,
      path: "/api/groups/:id/messages",
      responses: {
        200: z.array(z.custom<typeof groupMessages.$inferSelect & { user: typeof users.$inferSelect }>()),
      },
    },
    sendMessage: {
      method: "POST" as const,
      path: "/api/groups/:id/messages",
      input: z.object({ content: z.string() }),
      responses: {
        201: z.custom<typeof groupMessages.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    myGroups: {
      method: "GET" as const,
      path: "/api/groups/my-groups",
      responses: {
        200: z.array(z.number()),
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
