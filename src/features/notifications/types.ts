import type { Id } from "@/types/domain";

/** GET /notifications item. `link` is a path inside this app. */
export type AppNotification = {
  _id: Id;
  type: string;
  title: string;
  body?: string;
  link?: string;
  data?: Record<string, string | number | boolean>;
  readAt?: string;
  createdAt: string;
};

export type NotificationPage = {
  data: AppNotification[];
  meta: { page: number; limit: number; total: number; unread: number };
};
