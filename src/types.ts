export type Lang = 'bn' | 'en';
export type RouteMode = 'auto' | 'fast' | 'deep';
export type AccentKey = 'emerald' | 'indigo' | 'amber' | 'rose';
export type UserRole = 'user' | 'admin';

export interface AppFeatures {
  ecommerceHub: boolean;
  skillsLibrary: boolean;
  voiceTyping: boolean;
  proModeEnabled: boolean;
  defaultEasyMode: boolean;
  allowGuestChat: boolean;
}

export interface Skill {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  promptTemplate: string;
  category: 'marketing' | 'writing' | 'learning' | 'code' | 'business';
  enabled: boolean;
  sortOrder: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  model?: string;
  mode?: RouteMode;
  feedback?: 'up' | 'down' | null;
  createdAt: string;
}

export interface ChatSummary {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: string;
  createdAt: string;
}

export interface ChatSession extends ChatSummary {
  userId: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  photoURL: string;
  role: UserRole;
  banned: boolean;
  dailyLimitOverride: number | null;
  messagesToday: number;
  lastMessageDate: string;
  totalMessages: number;
  createdAt: string;
  lastSeenAt: string;
}

export interface QuotaStatus {
  isGuest: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
}

export interface PublicConfig {
  appName: string;
  guestDailyLimit: number;
  userDailyLimit: number;
  maintenanceMode: boolean;
  noticeBannerBn: string;
  noticeBannerEn: string;
  features: AppFeatures;
  skills: Skill[];
}

export interface BootstrapResponse {
  config: PublicConfig;
  quota: QuotaStatus;
  user: UserProfile | null;
  isAdmin: boolean;
}

export interface AdminSettings {
  gatewayBaseUrl: string;
  apiKeyConfigured: boolean;
  apiKeyLast4: string;
  apiKeySource: 'admin' | 'env' | 'none';
  defaultModel: string;
  fastModel: string;
  deepModel: string;
  maxTokens: number;
  systemPrompt: string;
  guestDailyLimit: number;
  userDailyLimit: number;
  monthlyBudgetMessages: number;
  maintenanceMode: boolean;
  noticeBannerBn: string;
  noticeBannerEn: string;
  features: AppFeatures;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsersToday: number;
  bannedUsers: number;
  totalChats: number;
  totalMessages: number;
  messagesToday: number;
  guestMessagesToday: number;
  registeredMessagesToday: number;
  monthlyMessagesUsed: number;
  monthlyBudgetMessages: number;
  totalEstimatedTokens: number;
  gatewayConfigured: boolean;
  dailyBreakdown: Array<{
    date: string;
    total: number;
    guest: number;
    user: number;
  }>;
  modelBreakdown: Array<{
    model: string;
    count: number;
  }>;
}
