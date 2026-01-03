import { db } from "./db";
import {
  users, profiles, connections, messages, questions, answers, notifications,
  type InsertProfile, type InsertConnection, type InsertMessage, type InsertAnswer, type InsertNotification,
  type Profile, type Connection, type Message, type Question, type Answer, type User, type Notification, type UserWithProfile
} from "@shared/schema";
import { eq, or, and, desc, ne, ilike, not, asc } from "drizzle-orm";
import { authStorage, type IAuthStorage } from "./replit_integrations/auth/storage";

export interface IStorage extends IAuthStorage {
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(userId: string, profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, profile: Partial<InsertProfile>): Promise<Profile>;
  getProfiles(filters?: { age?: number; location?: string; phase?: string }, currentUserId?: string): Promise<(User & { profile: Profile | null })[]>;
  getUserWithProfile(userId: string): Promise<(User & { profile: Profile | null }) | undefined>;
  
  createConnectionRequest(request: InsertConnection & { requesterId: string }): Promise<Connection>;
  updateConnectionStatus(id: number, status: string): Promise<Connection>;
  getConnections(userId: string): Promise<(Connection & { otherUser: User })[]>;
  getConnection(id: number): Promise<Connection | undefined>;

  sendMessage(message: InsertMessage & { senderId: string }): Promise<Message>;
  getMessages(userId1: string, userId2: string): Promise<Message[]>;

  getCurrentQuestion(): Promise<Question | undefined>;
  getQuestions(): Promise<Question[]>;
  createAnswer(answer: InsertAnswer & { userId: string }): Promise<Answer>;
  getAnswers(questionId: number): Promise<(Answer & { user: User })[]>;
  
  getNotifications(userId: string): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  markNotificationRead(id: number): Promise<Notification>;
  createNotification(notification: InsertNotification): Promise<Notification>;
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

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [notif] = await db.insert(notifications).values(notification).returning();
    return notif;
  }

  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(userId: string, profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values({ ...profile, userId }).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const [updated] = await db.update(profiles).set(updates).where(eq(profiles.userId, userId)).returning();
    return updated;
  }

  async getProfiles(filters: { age?: number; location?: string; phase?: string }, currentUserId: string): Promise<(User & { profile: Profile | null })[]> {
    let query = db.select().from(users).leftJoin(profiles, eq(users.id, profiles.userId)).where(not(eq(users.id, currentUserId)));

    if (filters.age) query = query.where(eq(profiles.age, filters.age));
    if (filters.location) query = query.where(ilike(profiles.location, `%${filters.location}%`));
    if (filters.phase) query = query.where(eq(profiles.phase, filters.phase));

    const results = await query;
    return results.map(r => ({ ...r.users, profile: r.profiles }));
  }

  async getUserWithProfile(userId: string): Promise<UserWithProfile | undefined> {
    const [result] = await db.select().from(users).leftJoin(profiles, eq(users.id, profiles.userId)).where(eq(users.id, userId));
    if (!result) return undefined;
    return { ...result.users, profile: result.profiles };
  }

  async createConnectionRequest(request: InsertConnection): Promise<Connection> {
    const [conn] = await db.insert(connections).values(request).returning();
    return conn;
  }

  async updateConnectionStatus(id: number, status: string): Promise<Connection> {
    const [conn] = await db.update(connections).set({ status }).where(eq(connections.id, id)).returning();
    return conn;
  }

  async getConnections(userId: string): Promise<(Connection & { requester: User; receiver: User })[]> {
    const results = await db.select({
      connection: connections,
    })
    .from(connections)
    .where(or(eq(connections.requesterId, userId), eq(connections.receiverId, userId)));
    
    const finalResults = await Promise.all(results.map(async (r) => {
      const requester = await authStorage.getUser(r.connection.requesterId);
      const receiver = await authStorage.getUser(r.connection.receiverId);
      return {
        ...r.connection,
        requester: requester!,
        receiver: receiver!
      };
    }));

    return finalResults;
  }

  async sendMessage(message: InsertMessage): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(userId1: string, userId2: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(or(
        and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
      ))
      .orderBy(asc(messages.createdAt));
  }

  async getCurrentQuestion(): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).orderBy(desc(questions.createdAt)).limit(1);
    return q;
  }

  async getQuestions(): Promise<Question[]> {
    return await db.select().from(questions).orderBy(desc(questions.createdAt));
  }

  async createAnswer(answer: InsertAnswer & { userId: string }): Promise<Answer> {
    const [a] = await db.insert(answers).values(answer).returning();
    return a;
  }

  async getAnswers(questionId: number): Promise<(Answer & { user: User })[]> {
    const results = await db.select().from(answers).leftJoin(users, eq(answers.userId, users.id)).where(eq(answers.questionId, questionId));
    return results.map(r => ({ ...r.answers, user: r.users! }));
  }

  async seedQuestions(): Promise<void> {
    const existing = await db.select().from(questions);
    if (existing.length === 0) {
      await db.insert(questions).values([
        { content: "What's one thing you're grateful for today?" },
        { content: "How are you practicing self-care this week?" },
        { content: "What's a challenge you've overcome recently?" }
      ]);
    }
  }

  // Auth methods delegated to authStorage
  getUser(id: string) { return authStorage.getUser(id); }
  upsertUser(user: any) { return authStorage.upsertUser(user); }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const [updated] = await db.update(profiles).set(updates).where(eq(profiles.userId, userId)).returning();
    return updated;
  }

  async getProfiles(filters: { age?: number; location?: string; phase?: string }, currentUserId: string): Promise<(User & { profile: Profile | null })[]> {
    let query = db.select().from(users).leftJoin(profiles, eq(users.id, profiles.userId)).where(not(eq(users.id, currentUserId)));

    if (filters.age) query = query.where(eq(profiles.age, filters.age));
    if (filters.location) query = query.where(ilike(profiles.location, `%${filters.location}%`));
    if (filters.phase) query = query.where(eq(profiles.phase, filters.phase));

    const results = await query;
    return results.map(r => ({ ...r.users, profile: r.profiles }));
  }

  async getUserWithProfile(userId: string): Promise<UserWithProfile | undefined> {
    const [result] = await db.select().from(users).leftJoin(profiles, eq(users.id, profiles.userId)).where(eq(users.id, userId));
    if (!result) return undefined;
    return { ...result.users, profile: result.profiles };
  }

  async createConnectionRequest(request: InsertConnection): Promise<Connection> {
    const [conn] = await db.insert(connections).values(request).returning();
    return conn;
  }

  async updateConnectionStatus(id: number, status: string): Promise<Connection> {
    const [conn] = await db.update(connections).set({ status }).where(eq(connections.id, id)).returning();
    return conn;
  }

  async getConnections(userId: string): Promise<(Connection & { requester: User; receiver: User })[]> {
    const results = await db.select({
      connection: connections,
      requester: users,
      receiver: users
    })
    .from(connections)
    .leftJoin(users, eq(connections.requesterId, users.id))
    // We need a way to join users twice, but for now we'll just fetch users separately or map
    .where(or(eq(connections.requesterId, userId), eq(connections.receiverId, userId)));
    
    // Improved mapping logic
    const finalResults = await Promise.all(results.map(async (r) => {
      const requester = await authStorage.getUser(r.connection.requesterId);
      const receiver = await authStorage.getUser(r.connection.receiverId);
      return {
        ...r.connection,
        requester: requester!,
        receiver: receiver!
      };
    }));

    return finalResults;
  }

  async sendMessage(message: InsertMessage): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(userId1: string, userId2: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(or(
        and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
      ))
      .orderBy(asc(messages.createdAt));
  }

  async getCurrentQuestion(): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).orderBy(desc(questions.createdAt)).limit(1);
    return q;
  }

  async getQuestions(): Promise<Question[]> {
    return await db.select().from(questions).orderBy(desc(questions.createdAt));
  }

  async createAnswer(answer: InsertAnswer & { userId: string }): Promise<Answer> {
    const [a] = await db.insert(answers).values(answer).returning();
    return a;
  }

  async getAnswers(questionId: number): Promise<(Answer & { user: User })[]> {
    const results = await db.select().from(answers).leftJoin(users, eq(answers.userId, users.id)).where(eq(answers.questionId, questionId));
    return results.map(r => ({ ...r.answers, user: r.users! }));
  }

  async seedQuestions(): Promise<void> {
    const existing = await db.select().from(questions);
    if (existing.length === 0) {
      await db.insert(questions).values([
        { content: "What's one thing you're grateful for today?" },
        { content: "How are you practicing self-care this week?" },
        { content: "What's a challenge you've overcome recently?" }
      ]);
    }
  }

  // Auth methods delegated to authStorage
  getUser(id: string) { return authStorage.getUser(id); }
  upsertUser(user: any) { return authStorage.upsertUser(user); }

  async createProfile(userId: string, profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values({ ...profile, userId }).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile> {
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

    if (currentUserId) {
      // Exclude current user
      // Note: filter logic needs to be careful with joins. 
      // Drizzle doesn't support .where(ne(users.id, currentUserId)) directly on the join result easily in one chain without careful construction
    }

    const results = await query;
    
    // Filter in memory for simplicity or refine query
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

  async createConnectionRequest(request: InsertConnection & { requesterId: string }): Promise<Connection> {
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

  async sendMessage(message: InsertMessage & { senderId: string }): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(userId1: string, userId2: string): Promise<Message[]> {
    return await db.select().from(messages).where(
      or(
        and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
      )
    ).orderBy(desc(messages.createdAt));
  }

  async getCurrentQuestion(): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).orderBy(desc(questions.weekStartDate)).limit(1);
    return q;
  }

  async getQuestions(): Promise<Question[]> {
    return await db.select().from(questions).orderBy(desc(questions.weekStartDate));
  }

  async createAnswer(answer: InsertAnswer & { userId: string }): Promise<Answer> {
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
}

export const storage = new DatabaseStorage();
