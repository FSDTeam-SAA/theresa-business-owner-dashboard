import type { ListParams } from "@/lib/http";

/** One place for TanStack Query keys so mutations can invalidate precisely. */
export const queryKeys = {
  currentUser: ["user", "profile"] as const,
  businessProfile: ["business", "profile"] as const,
  overview: ["dashboard", "business"] as const,
  matches: (params: ListParams = {}) => ["matches", params] as const,
  matchesAll: ["matches"] as const,
  bookkeeper: (id: string) => ["bookkeeper", id] as const,
  reviewsFor: (userId: string) => ["reviews", "user", userId] as const,
  requests: (params: ListParams = {}) => ["requests", params] as const,
  requestsAll: ["requests"] as const,
  meetings: (params: ListParams = {}) => ["meetings", params] as const,
  meetingsAll: ["meetings"] as const,
  engagements: ["engagements"] as const,
  engagement: (id: string) => ["engagements", id] as const,
  inbox: ["messages", "inbox"] as const,
  thread: (id: string) => ["messages", "thread", id] as const,
  supportThread: ["messages", "support"] as const,
  notificationsAll: ["notifications"] as const,
  notifications: ["notifications", "list"] as const,
  notificationsUnread: ["notifications", "unread"] as const,
  subscriptionPlans: ["subscribe", "plans"] as const,
  activeSubscriptions: ["payment", "active"] as const,
  paymentHistory: ["payment", "history"] as const,
};
