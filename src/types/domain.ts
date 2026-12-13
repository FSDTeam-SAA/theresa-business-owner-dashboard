// Shapes returned by the NestJS backend (theresamccoy_backend_nestjs).
// Contact fields (email, phone, address, ...) are redacted by the API unless
// the caller owns the record or a paid engagement unlocked them, so they are
// always optional here.

export type Id = string;

/** A populated `User` reference (`firstName lastName profilePicture`). */
export type UserRef = {
  _id: Id;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  role?: string;
  email?: string;
};

export type CurrentUser = UserRef & {
  email?: string;
  phoneNumber?: string;
  address?: string;
  role: string;
  /** Given at business sign-up; pre-fills the intake form's business name. */
  companyName?: string;
  status?: "active" | "suspended";
  createdAt?: string;
};

export type BusinessStatus = "pending" | "approved" | "rejected";

export type BusinessProfile = {
  _id: Id;
  userId: Id;
  fullName: string;
  businessName: string;
  businessEmail?: string;
  businessPhoneNumber?: string;
  preferredLanguage: string;
  industry: string;
  entityType: string;
  yearsInBusiness: number;
  numberOfEmployees: number;
  businessLocation?: string;
  website?: string;
  supportType: string;
  engagementTypes: string[];
  annualSales: string;
  onsiteOrVirtual: string;
  whereDoYouStandToday: string[];
  currentSystem: string;
  monthlyTransactionVolume: string;
  servicesYouAreLookingFor: string[];
  interestedIn: string[];
  businessCoaching: string;
  monthlyBudgetRange: string;
  anythingElse?: string;
  status: BusinessStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type BusinessProfileInput = Omit<
  BusinessProfile,
  "_id" | "userId" | "status" | "createdAt" | "updatedAt"
>;

export type BookkeeperCertification = {
  _id?: Id;
  title: string;
  issuer?: string;
  year?: number;
  documentUrl?: string;
};

export type BookkeeperPortfolio = {
  _id?: Id;
  title: string;
  description?: string;
  department?: string;
  fileUrl?: string;
};

export type Bookkeeper = {
  _id: Id;
  userId?: Id | UserRef;
  status?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  city?: string;
  state?: string;
  profilePicture?: string;
  professionalTitle?: string;
  profileTagline?: string;
  professionalBio?: string;
  languages?: string[];
  skills?: string[];
  certifications?: BookkeeperCertification[];
  portfolio?: BookkeeperPortfolio[];
  hourlyRate?: number;
  yearsOfExperience?: number;
  experience?: string;
  availability?: string;
  industryExperience?: string;
  bookkeepingselect?: string[];
  workArrangement?: string;
  engagmentType?: string;
};

/** AI rerank of the best rule matches: fit score, why, and what is missing. */
export type AiMatchInfo = {
  score: number;
  reasons: string[];
  skillGaps: string[];
};

export type BookkeeperMatch = {
  bookkeeper: Bookkeeper;
  matchScore: number;
  matchedOn: string[];
  /** Null for candidates the AI did not rank, or when the AI was unavailable. */
  ai?: AiMatchInfo | null;
};

export type RequestStatus = "pending" | "accepted" | "rejected";

export type InterviewRequest = {
  _id: Id;
  bookkeeperId: Bookkeeper | Id;
  businessId: (BusinessProfile & { userId?: UserRef | Id }) | Id;
  status: RequestStatus;
  projectTitle?: string;
  projectValue?: number;
  deadline?: string;
  note?: string;
  createdAt: string;
  updatedAt?: string;
};

export type InterviewRequestInput = {
  projectTitle?: string;
  projectValue?: number;
  deadline?: string;
  note?: string;
};

export type MeetingStatus = "pending" | "scheduled" | "completed" | "cancelled";

export type MeetingSchedule = {
  _id: Id;
  requestId?: InterviewRequest | Id;
  bookkeeperId?: Bookkeeper | Id;
  businessId?: BusinessProfile | Id;
  date: string;
  time: string;
  meetingLink: string;
  meetingNote?: string;
  status: MeetingStatus;
  createdAt?: string;
};

export type EngagementStatus =
  | "contacted"
  | "bookkeeper_signed"
  | "awaiting_payment"
  | "active"
  | "completed"
  | "cancelled";

export type Milestone = {
  _id: Id;
  title: string;
  description?: string;
  dueDate?: string;
  status: "pending" | "in_progress" | "done";
  completedAt?: string;
};

export type Engagement = {
  _id: Id;
  requestId?: Id;
  meetingId?: Id;
  /** Business owner `User`, populated with name and photo. */
  businessId: UserRef | Id;
  /** Bookkeeper `User`, populated with name and photo. */
  bookkeeperId: UserRef | Id;
  projectTitle?: string;
  projectDetails: string;
  contractText?: string;
  projectValueCents: number;
  platformFeeCents: number;
  currency: string;
  status: EngagementStatus;
  paymentStatus: "unpaid" | "paid" | "refunded";
  contactUnlocked?: boolean;
  bookkeeperSignature?: string;
  businessSignature?: string;
  bookkeeperSignedAt?: string;
  businessSignedAt?: string;
  paidAt?: string;
  completedAt?: string;
  deadline?: string;
  scopeSummary?: { title: string; status?: string }[];
  projectFiles?: { name: string; url: string }[];
  timeline?: { title: string; date?: string; completed?: boolean }[];
  milestones?: Milestone[];
  declineReason?: string;
  createdAt: string;
  updatedAt?: string;
};

/** A vault file shared in a message (`GET /documents/:id/download`). */
export type MessageAttachment = {
  _id: Id;
  title: string;
  originalName?: string;
  mime?: string;
  size?: number;
};

export type EngagementMessage = {
  _id: Id;
  engagementId: Id;
  senderId: Id | UserRef;
  text: string;
  attachments?: MessageAttachment[];
  readAt?: string;
  createdAt: string;
};

export type SupportMessage = {
  _id: Id;
  userId: Id | UserRef;
  senderId: Id | UserRef;
  text: string;
  createdAt: string;
};

export type MessagesInbox = {
  supportThread: { title: string; lastMessage: SupportMessage | null };
  engagements: {
    engagementId: Id;
    projectTitle?: string;
    status: EngagementStatus;
    otherParty: UserRef | Id;
    lastMessage: EngagementMessage | null;
  }[];
};

export type Review = {
  _id: Id;
  engagementId: Id | { _id: Id; projectTitle?: string };
  reviewerId: Id | UserRef;
  revieweeId: Id;
  rating: number;
  comment: string;
  createdAt: string;
};

export type ReviewSummary = { averageRating: number; totalReviews: number };

export type BusinessOverview = {
  businessId: Id | null;
  businessStatus: BusinessStatus | "not_started";
  businessName: string | null;
  activeEngagementsCount: number;
  totalEngagementsCount: number;
  pendingRequestsCount: number;
  upcomingMeetingsCount: number;
  recentMessages: (EngagementMessage & { senderId: UserRef | Id })[];
};

export type PaymentIntentResponse = {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
};

/** `GET /subscribe` item. `durationDays` 0 = one-off, never lapses. */
export type SubscriptionPlan = {
  _id: Id;
  planName: string;
  price: number;
  features: string[];
  durationDays: number;
};

/** `GET /payment/me/active` item. */
export type ActiveSubscription = {
  _id: Id;
  amount: number;
  status: string;
  expiresAt?: string;
  createdAt: string;
  subscribe: {
    _id?: Id;
    planName: string;
    price: number;
    features: string[];
    durationDays: number;
  } | null;
};

/** `GET /payment/me/history` item (`subscribe` carries only `_id`/`price` today). */
export type PaymentRecord = {
  _id: Id;
  amount: number;
  paymentType: string;
  status: string;
  createdAt: string;
  expiresAt?: string;
  subscribe?: { _id: Id; planName?: string; name?: string; price?: number } | Id | null;
};
