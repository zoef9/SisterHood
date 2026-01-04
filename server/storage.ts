import { db } from "./db";
import {
  users, profiles, connections, messages, questions, answers, notifications,
  type Profile, type Connection, type Message, type Question, type Answer, type User, type Notification, type UserWithProfile
} from "@shared/schema";
import { eq, or, and, desc, ne, ilike, not, asc } from "drizzle-orm";
import { authStorage, type IAuthStorage } from "./replit_integrations/auth/storage";

export interface IStorage extends IAuthStorage {
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(userId: string, profile: any): Promise<Profile>;
  updateProfile(userId: string, profile: any): Promise<Profile>;
  getProfiles(filters?: { age?: number; location?: string; phase?: string }, currentUserId?: string): Promise<(User & { profile: Profile | null })[]>;
  getUserWithProfile(userId: string): Promise<(User & { profile: Profile | null }) | undefined>;
  
  createConnectionRequest(request: any): Promise<Connection>;
  updateConnectionStatus(id: number, status: string): Promise<Connection>;
  getConnections(userId: string): Promise<(Connection & { otherUser: User })[]>;
  getConnection(id: number): Promise<Connection | undefined>;

  sendMessage(message: any): Promise<Message>;
  getMessages(userId1: string, userId2: string): Promise<Message[]>;

  getCurrentQuestion(): Promise<Question | undefined>;
  getQuestions(): Promise<Question[]>;
  createAnswer(answer: any): Promise<Answer>;
  getAnswers(questionId: number): Promise<(Answer & { user: User })[]>;
  
  getNotifications(userId: string): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  markNotificationRead(id: number): Promise<Notification>;
  createNotification(notification: any): Promise<Notification>;
}

export class DatabaseStorage implements IStorage {
  async getNotifications(userId: string): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const results = await db.select().from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return results.length;
  }

  async markNotificationRead(id: number): Promise<Notification> {
    const [notif] = await db.update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    return notif;
  }

  async createNotification(notification: any): Promise<Notification> {
    const [notif] = await db.insert(notifications).values(notification).returning();
    return notif;
  }

  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(userId: string, profile: any): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values({ ...profile, userId }).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: any): Promise<Profile> {
    const [updated] = await db.update(profiles).set(updates).where(eq(profiles.userId, userId)).returning();
    return updated;
  }

  async getProfiles(filters?: { age?: number; location?: string; phase?: string }, currentUserId?: string): Promise<(User & { profile: Profile | null })[]> {
    let query = db.select({
      user: users,
      profile: profiles,
    })
    .from(users)
    .leftJoin(profiles, eq(users.id, profiles.userId));

    const results = await query;
    
    return results.map(r => ({ ...r.user, profile: r.profile }))
      .filter(u => u.id !== currentUserId)
      .filter(u => {
        if (!filters) return true;
        if (filters.phase && u.profile?.phase !== filters.phase) return false;
        if (filters.location && !u.profile?.location?.toLowerCase().includes(filters.location.toLowerCase())) return false;
        return true;
      });
  }

  async getUserWithProfile(userId: string): Promise<(User & { profile: Profile | null }) | undefined> {
     const [result] = await db.select({
      user: users,
      profile: profiles,
    })
    .from(users)
    .leftJoin(profiles, eq(users.id, profiles.userId))
    .where(eq(users.id, userId));

    if (!result) return undefined;
    return { ...result.user, profile: result.profile };
  }

  async createConnectionRequest(request: any): Promise<Connection> {
    const [conn] = await db.insert(connections).values(request).returning();
    return conn;
  }

  async updateConnectionStatus(id: number, status: string): Promise<Connection> {
    const [conn] = await db.update(connections).set({ status }).where(eq(connections.id, id)).returning();
    return conn;
  }

  async getConnections(userId: string): Promise<(Connection & { otherUser: User })[]> {
    const sent = await db.select({
      conn: connections,
      other: users
    }).from(connections)
      .innerJoin(users, eq(connections.receiverId, users.id))
      .where(eq(connections.requesterId, userId));

    const received = await db.select({
      conn: connections,
      other: users
    }).from(connections)
      .innerJoin(users, eq(connections.requesterId, users.id))
      .where(eq(connections.receiverId, userId));

    return [...sent, ...received].map(r => ({ ...r.conn, otherUser: r.other }));
  }

  async getConnection(id: number): Promise<Connection | undefined> {
    const [conn] = await db.select().from(connections).where(eq(connections.id, id));
    return conn;
  }

  async sendMessage(message: any): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(userId1: string, userId2: string): Promise<Message[]> {
    return await db.select().from(messages).where(
      or(
        and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
      )
    ).orderBy(asc(messages.createdAt));
  }

  async getCurrentQuestion(): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).orderBy(desc(questions.weekStartDate)).limit(1);
    return q;
  }

  async getQuestions(): Promise<Question[]> {
    return await db.select().from(questions).orderBy(desc(questions.weekStartDate));
  }

  async createAnswer(answer: any): Promise<Answer> {
    const [ans] = await db.insert(answers).values(answer).returning();
    return ans;
  }

  async getAnswers(questionId: number): Promise<(Answer & { user: User })[]> {
    const results = await db.select({
      answer: answers,
      user: users
    }).from(answers)
      .innerJoin(users, eq(answers.userId, users.id))
      .where(eq(answers.questionId, questionId));
    
    return results.map(r => ({ ...r.answer, user: r.user }));
  }

  async seedQuestions() {
    const existing = await this.getQuestions();
    if (existing.length === 0) {
      await db.insert(questions).values([
        { content: "What has been your biggest challenge this week?" },
        { content: "Share a small win you celebrated recently." },
        { content: "What is your favorite self-care routine?" },
      ]);
    }
  }

  getUser(id: string) { return authStorage.getUser(id); }
  upsertUser(user: any) { return authStorage.upsertUser(user); }
}

export const storage = new DatabaseStorage();
