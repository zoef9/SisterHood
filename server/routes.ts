import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Profile Routes
  app.get(api.profiles.me.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    res.json(profile);
  });

  app.put(api.profiles.update.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const existing = await storage.getProfile(userId);
    let profile;
    const input = api.profiles.update.input.parse(req.body);
    
    if (existing) {
      profile = await storage.updateProfile(userId, input);
    } else {
      // Create if not exists (upsert logic basically)
      // Note: input is partial, so we might miss required fields if creating from scratch with partial input.
      // Ideally UI ensures we send full profile on creation.
      // Casting to any to satisfy type for creation if fields are missing (assuming user fills them)
      profile = await storage.createProfile(userId, input as any);
    }
    res.json(profile);
  });

  app.get(api.profiles.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const filters = req.query;
    const users = await storage.getProfiles({
      age: filters.age ? parseInt(filters.age as string) : undefined,
      location: filters.location as string,
      phase: filters.phase as string,
    }, userId);
    res.json(users);
  });

  app.get(api.profiles.get.path, isAuthenticated, async (req, res) => {
    const user = await storage.getUserWithProfile(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  });

  // Notifications
  app.get(api.notifications.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const notifications = await storage.getNotifications(userId);
    res.json(notifications);
  });

  app.get(api.notifications.unreadCount.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const count = await storage.getUnreadNotificationCount(userId);
    res.json({ count });
  });

  app.patch(api.notifications.markRead.path, isAuthenticated, async (req: any, res) => {
    const notifId = parseInt(req.params.id);
    const updated = await storage.markNotificationRead(notifId);
    res.json(updated);
  });

  // Connections - add notification
  app.post(api.connections.request.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.connections.request.input.parse(req.body);
    
    if (input.receiverId === userId) {
      return res.status(400).json({ message: "Cannot connect with yourself" });
    }

    const connection = await storage.createConnectionRequest({
      ...input,
      requesterId: userId,
    });

    // Create notification for receiver
    await storage.createNotification({
      userId: input.receiverId,
      type: "connection_request",
      content: "Someone wants to connect with you!",
      sourceId: connection.id.toString(),
    });

    res.status(201).json(connection);
  });

  app.patch(api.connections.respond.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const connectionId = parseInt(req.params.id);
    const { status } = req.body;
    
    const connection = await storage.getConnection(connectionId);
    if (!connection) {
      return res.status(404).json({ message: "Connection not found" });
    }
    
    if (connection.receiverId !== userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const updated = await storage.updateConnectionStatus(connectionId, status);
    res.json(updated);
  });

  app.get(api.connections.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const connections = await storage.getConnections(userId);
    res.json(connections);
  });

  // Messages
  app.post(api.messages.send.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.messages.send.input.parse(req.body);
    const message = await storage.sendMessage({ ...input, senderId: userId });
    res.status(201).json(message);
  });

  app.get(api.messages.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const otherUserId = req.params.otherUserId;
    const messages = await storage.getMessages(userId, otherUserId);
    res.json(messages);
  });

  // Questions & Answers
  app.get(api.questions.current.path, isAuthenticated, async (req, res) => {
    const question = await storage.getCurrentQuestion();
    if (!question) {
      return res.status(404).json({ message: "No active question" });
    }
    res.json(question);
  });

  app.get(api.questions.list.path, isAuthenticated, async (req, res) => {
    const questions = await storage.getQuestions();
    res.json(questions);
  });

  app.post(api.answers.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.answers.create.input.parse(req.body);
    const answer = await storage.createAnswer({ ...input, userId });
    res.status(201).json(answer);
  });

  app.get(api.answers.list.path, isAuthenticated, async (req, res) => {
    const questionId = parseInt(req.params.questionId);
    const answers = await storage.getAnswers(questionId);
    res.json(answers);
  });

  // Seed questions on startup
  await storage.seedQuestions();

  return httpServer;
}
