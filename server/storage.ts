import { db } from "./db";
import {
  users, profiles, connections, messages, questions, answers, notifications,
  events, eventRsvps, groups, groupMembers, groupMessages,
  type Profile, type Connection, type Message, type Question, type Answer, type User, type Notification, type UserWithProfile,
  type Event, type EventRsvp, type Group, type GroupMember, type GroupMessage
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
  
  // Events
  getEvents(): Promise<(Event & { creator: User; rsvpCount: number })[]>;
  getEvent(id: number): Promise<(Event & { creator: User; rsvps: (EventRsvp & { user: User })[] }) | undefined>;
  createEvent(creatorId: string, event: any): Promise<Event>;
  rsvpEvent(eventId: number, userId: string): Promise<EventRsvp>;
  unrsvpEvent(eventId: number, userId: string): Promise<void>;
  getUserRsvps(userId: string): Promise<number[]>;
  
  // Groups
  getGroups(): Promise<(Group & { creator: User; memberCount: number })[]>;
  getGroup(id: number): Promise<(Group & { creator: User; members: (GroupMember & { user: User })[] }) | undefined>;
  createGroup(creatorId: string, group: any): Promise<Group>;
  joinGroup(groupId: number, userId: string): Promise<GroupMember>;
  leaveGroup(groupId: number, userId: string): Promise<void>;
  getGroupMessages(groupId: number): Promise<(GroupMessage & { user: User })[]>;
  sendGroupMessage(groupId: number, userId: string, content: string): Promise<GroupMessage>;
  getUserGroups(userId: string): Promise<number[]>;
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

  // Events
  async getEvents(): Promise<(Event & { creator: User; rsvpCount: number })[]> {
    const allEvents = await db.select({
      event: events,
      creator: users,
    }).from(events)
      .innerJoin(users, eq(events.creatorId, users.id))
      .orderBy(asc(events.date));
    
    const result = await Promise.all(allEvents.map(async (e) => {
      const rsvps = await db.select().from(eventRsvps).where(eq(eventRsvps.eventId, e.event.id));
      return { ...e.event, creator: e.creator, rsvpCount: rsvps.length };
    }));
    return result;
  }

  async getEvent(id: number): Promise<(Event & { creator: User; rsvps: (EventRsvp & { user: User })[] }) | undefined> {
    const [eventData] = await db.select({
      event: events,
      creator: users,
    }).from(events)
      .innerJoin(users, eq(events.creatorId, users.id))
      .where(eq(events.id, id));
    
    if (!eventData) return undefined;
    
    const rsvpData = await db.select({
      rsvp: eventRsvps,
      user: users,
    }).from(eventRsvps)
      .innerJoin(users, eq(eventRsvps.userId, users.id))
      .where(eq(eventRsvps.eventId, id));
    
    return {
      ...eventData.event,
      creator: eventData.creator,
      rsvps: rsvpData.map(r => ({ ...r.rsvp, user: r.user })),
    };
  }

  async createEvent(creatorId: string, event: any): Promise<Event> {
    const [newEvent] = await db.insert(events).values({ ...event, creatorId }).returning();
    return newEvent;
  }

  async rsvpEvent(eventId: number, userId: string): Promise<EventRsvp> {
    const existing = await db.select().from(eventRsvps)
      .where(and(eq(eventRsvps.eventId, eventId), eq(eventRsvps.userId, userId)));
    if (existing.length > 0) {
      return existing[0];
    }
    const [rsvp] = await db.insert(eventRsvps).values({ eventId, userId }).returning();
    return rsvp;
  }

  async unrsvpEvent(eventId: number, userId: string): Promise<void> {
    await db.delete(eventRsvps).where(and(eq(eventRsvps.eventId, eventId), eq(eventRsvps.userId, userId)));
  }

  async getUserRsvps(userId: string): Promise<number[]> {
    const rsvps = await db.select().from(eventRsvps).where(eq(eventRsvps.userId, userId));
    return rsvps.map(r => r.eventId);
  }

  // Groups
  async getGroups(): Promise<(Group & { creator: User; memberCount: number })[]> {
    const allGroups = await db.select({
      group: groups,
      creator: users,
    }).from(groups)
      .innerJoin(users, eq(groups.creatorId, users.id))
      .orderBy(desc(groups.createdAt));
    
    const result = await Promise.all(allGroups.map(async (g) => {
      const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, g.group.id));
      return { ...g.group, creator: g.creator, memberCount: members.length };
    }));
    return result;
  }

  async getGroup(id: number): Promise<(Group & { creator: User; members: (GroupMember & { user: User })[] }) | undefined> {
    const [groupData] = await db.select({
      group: groups,
      creator: users,
    }).from(groups)
      .innerJoin(users, eq(groups.creatorId, users.id))
      .where(eq(groups.id, id));
    
    if (!groupData) return undefined;
    
    const memberData = await db.select({
      member: groupMembers,
      user: users,
    }).from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .where(eq(groupMembers.groupId, id));
    
    return {
      ...groupData.group,
      creator: groupData.creator,
      members: memberData.map(m => ({ ...m.member, user: m.user })),
    };
  }

  async createGroup(creatorId: string, group: any): Promise<Group> {
    const [newGroup] = await db.insert(groups).values({ ...group, creatorId }).returning();
    await db.insert(groupMembers).values({ groupId: newGroup.id, userId: creatorId });
    return newGroup;
  }

  async joinGroup(groupId: number, userId: string): Promise<GroupMember> {
    const existing = await db.select().from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    if (existing.length > 0) {
      return existing[0];
    }
    const [member] = await db.insert(groupMembers).values({ groupId, userId }).returning();
    return member;
  }

  async leaveGroup(groupId: number, userId: string): Promise<void> {
    await db.delete(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  }

  async getGroupMessages(groupId: number): Promise<(GroupMessage & { user: User })[]> {
    const msgs = await db.select({
      message: groupMessages,
      user: users,
    }).from(groupMessages)
      .innerJoin(users, eq(groupMessages.userId, users.id))
      .where(eq(groupMessages.groupId, groupId))
      .orderBy(asc(groupMessages.createdAt));
    
    return msgs.map(m => ({ ...m.message, user: m.user }));
  }

  async sendGroupMessage(groupId: number, userId: string, content: string): Promise<GroupMessage> {
    const [msg] = await db.insert(groupMessages).values({ groupId, userId, content }).returning();
    return msg;
  }

  async getUserGroups(userId: string): Promise<number[]> {
    const memberships = await db.select().from(groupMembers).where(eq(groupMembers.userId, userId));
    return memberships.map(m => m.groupId);
  }

  getUser(id: string) { return authStorage.getUser(id); }
  upsertUser(user: any) { return authStorage.upsertUser(user); }
}

export const storage = new DatabaseStorage();
