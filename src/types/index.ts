export interface Topic {
  id: number;
  name: string;
  room_count: number;
}

export interface Room {
  id: number;
  host: number | null;
  host_name: string | null;
  host_avatar: string | null;
  topic_names: string[]; // 1 to 5 topic names, sorted A-Z
  name: string;
  description: string | null;
  participants: number[];
  created: string;
  updated: string;
}

export interface Message {
  id: number;
  user: number;
  room: number;
  room_name: string;
  user_name: string | null;
  user_avatar: string | null;
  body: string;
  created: string;
  updated: string;
}

export interface User {
  id: number;
  name: string;
  username: string;
  bio: string | null;
  avatar: string | null;
}

export interface CurrentUser extends User {
  is_superuser: boolean;
  email: string;
}

export interface RoomFormValues {
  name: string;
  topic_names: string[];
  description: string;
}


// ---------- Admin panel ----------

// Admin list endpoints return one page at a time, wrapped like this
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AdminRoom {
  id: number;
  name: string;
  description: string | null;
  topic_names: string[]; // 1 to 5 names, sorted A-Z
  host: number | null;
  host_name: string | null;
  participants: number[];
  participant_names: string[];
  message_count: number;
  created: string;
  updated: string;
}


export interface AdminTopic {
  id: number;
  name: string;
  room_count: number;
  rooms_left_without_topic: number; // rooms that would have no topic if this one is deleted
  room_ids: number[]; // the rooms that have this topic
  host_names: string[];
}

// What we SEND to create or edit a room: topics by NAME (1 to 5), the host by id
export interface AdminRoomInput {
  name: string;
  description: string;
  topic_names: string[];
  host: number;
}

// What we SEND to create or rename a topic (AdminTopic is what we receive)
export interface AdminTopicInput {
  name: string;
  room_ids?: number[]; // the FULL list of rooms that should have this topic; leave out = don't touch
}

// What we SEND to create or edit a user. password: leave it out to keep the old one
export interface AdminUserInput {
  name: string;
  username: string;
  email: string;
  bio: string;
  is_superuser: boolean;
  is_staff: boolean;
  is_active: boolean;
  password?: string;
}

export interface AdminUser {
  id: number;
  name: string;
  username: string;
  email: string;
  bio: string | null;
  avatar: string | null;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login: string | null;
    failed_login_count: number;
  last_failed_login: string | null;
  is_flagged: boolean; // many wrong passwords recently
}

// Edit answer: the user, plus a fresh token pair when you changed YOUR OWN password
export interface AdminUserUpdateResponse extends AdminUser {
  access?: string;
  refresh?: string;
}

// One row the import could not create. errors = the serializer's field errors,
// e.g. { email: ["This email already exists"] }
export interface ImportRowError {
  row: number;    
  label: string; // what the admin recognises the row by: email for users, name for topics
  errors: Record<string, string[]>;
}

// What the import endpoints (users, topics) send back
export interface ImportResult {
  created: number;
  failed: number;
  errors: ImportRowError[];
}

// Set when many accounts got suspicious failed logins at the same time
export interface AttackAlert {
  active: boolean;
  flagged_users: number;
  window_minutes: number;
}

// What /api/admin/stats/ sends back: one number per item
export interface AdminStats {
  users: number;
  active_users: number;
  admins: number;
  rooms: number;
  topics: number;
  messages: number;
  attack_alert: AttackAlert;
}

