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
    
    // Update user name if provided
    const { firstName, lastName, ...profileInput } = input as any;
    if (firstName || lastName) {
      await storage.upsertUser({ id: userId, firstName, lastName });
    }

    if (existing) {
      profile = await storage.updateProfile(userId, profileInput);
    } else {
      profile = await storage.createProfile(userId, profileInput as any);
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

  // Events
  app.get(api.events.myRsvps.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const rsvps = await storage.getUserRsvps(userId);
    res.json(rsvps);
  });

  app.get(api.events.list.path, isAuthenticated, async (req: any, res) => {
    const events = await storage.getEvents();
    res.json(events);
  });

  app.get(api.events.get.path, isAuthenticated, async (req: any, res) => {
    const eventId = parseInt(req.params.id);
    const event = await storage.getEvent(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    res.json(event);
  });

  app.post(api.events.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const body = { ...req.body, date: new Date(req.body.date) };
    const input = api.events.create.input.parse(body);
    const event = await storage.createEvent(userId, input);
    res.status(201).json(event);
  });

  app.post(api.events.rsvp.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const eventId = parseInt(req.params.id);
    const rsvp = await storage.rsvpEvent(eventId, userId);
    res.status(201).json(rsvp);
  });

  app.delete(api.events.unrsvp.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const eventId = parseInt(req.params.id);
    await storage.unrsvpEvent(eventId, userId);
    res.status(204).send();
  });

  // Groups
  app.get(api.groups.myGroups.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const groups = await storage.getUserGroups(userId);
    res.json(groups);
  });

  app.get(api.groups.list.path, isAuthenticated, async (req: any, res) => {
    const groups = await storage.getGroups();
    res.json(groups);
  });

  app.get(api.groups.get.path, isAuthenticated, async (req: any, res) => {
    const groupId = parseInt(req.params.id);
    const group = await storage.getGroup(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }
    res.json(group);
  });

  app.post(api.groups.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.groups.create.input.parse(req.body);
    const group = await storage.createGroup(userId, input);
    res.status(201).json(group);
  });

  app.post(api.groups.join.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const groupId = parseInt(req.params.id);
    const member = await storage.joinGroup(groupId, userId);
    res.status(201).json(member);
  });

  app.delete(api.groups.leave.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const groupId = parseInt(req.params.id);
    await storage.leaveGroup(groupId, userId);
    res.status(204).send();
  });

  app.get(api.groups.messages.path, isAuthenticated, async (req: any, res) => {
    const groupId = parseInt(req.params.id);
    const messages = await storage.getGroupMessages(groupId);
    res.json(messages);
  });

  app.post(api.groups.sendMessage.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const groupId = parseInt(req.params.id);
    const { content } = api.groups.sendMessage.input.parse(req.body);
    const message = await storage.sendGroupMessage(groupId, userId, content);
    res.status(201).json(message);
  });

  // Seed questions on startup
  await storage.seedQuestions();

  return httpServer;
}
