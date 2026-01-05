export interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: number;
  userId: string;
  bio: string | null;
  age: number | null;
  location: string | null;
  phase: string | null;
  isWoman: boolean | null;
}

export interface UserWithProfile extends User {
  profile: Profile | null;
}

export interface Event {
  id: number;
  creatorId: string;
  title: string;
  description: string | null;
  location: string | null;
  date: string;
  type: string;
  isOnline: boolean | null;
  createdAt: string;
  creator: User;
  rsvpCount: number;
}

export interface Group {
  id: number;
  name: string;
  description: string | null;
  phase: string | null;
  creatorId: string;
  createdAt: string;
  creator: User;
  memberCount: number;
}

export interface GroupMessage {
  id: number;
  groupId: number;
  userId: string;
  content: string;
  createdAt: string;
  user: User;
}

export interface Message {
  id: number;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  isRead: boolean | null;
}

export interface Connection {
  id: number;
  requesterId: string;
  receiverId: string;
  status: string;
  message: string | null;
  createdAt: string;
  otherUser: User;
}
