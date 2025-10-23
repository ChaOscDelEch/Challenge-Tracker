// User types
export interface User {
  id: number;
  displayName: string;
  email: string;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  displayName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// Challenge types
export const ChallengeStatus = {
  Open: 'Open',
  Running: 'Running',
  Completed: 'Completed'
} as const;

export type ChallengeStatus = typeof ChallengeStatus[keyof typeof ChallengeStatus];

export const ChallengeVisibility = {
  Public: 'Public',
  Private: 'Private'
} as const;

export type ChallengeVisibility = typeof ChallengeVisibility[keyof typeof ChallengeVisibility];

// Progress tracking types
export const ProgressType = {
  Accumulative: 'Accumulative', // Add progress toward goal (steps, pages, books)
  Countdown: 'Countdown' // Subtract progress from goal (days remaining, time left)
} as const;

export type ProgressType = typeof ProgressType[keyof typeof ProgressType];

export interface Challenge {
  id: number;
  title: string;
  description: string;
  status: ChallengeStatus;
  visibility: ChallengeVisibility;
  startDate: string;
  endDate: string;
  createdAt: string;
  owner: User;
  memberCount: number;
  isOwner: boolean;
  isMember: boolean;
  // Progress tracking
  goalAmount?: number;
  currentProgress?: number;
  progressUnit?: string;
  progressType?: ProgressType;
  progressEntries?: ProgressEntry[];
}

export interface CreateChallengeRequest {
  title: string;
  description: string;
  visibility: ChallengeVisibility;
  startDate: string;
  endDate: string;
  goalAmount?: number;
  progressUnit?: string;
  progressType?: ProgressType;
}

export interface UpdateChallengeRequest {
  title?: string;
  description?: string;
  visibility?: ChallengeVisibility;
  startDate?: string;
  endDate?: string;
}

// Membership types
export const MembershipStatus = {
  Pending: 'Pending',
  Active: 'Active',
  Left: 'Left'
} as const;

export type MembershipStatus = typeof MembershipStatus[keyof typeof MembershipStatus];

export interface Membership {
  id: number;
  userId: number;
  challengeId: number;
  status: MembershipStatus;
  joinedAt: string;
  approvedAt?: string;
  leftAt?: string;
  user: User;
  challengeTitle: string;
}

export interface JoinChallengeRequest {
  challengeId: number;
}

// Progress types
export interface ProgressEntry {
  id: number;
  userId: number;
  challengeId: number;
  amount: number;
  note?: string;
  loggedAt: string;
  createdAt: string;
  updatedAt?: string;
  user: User;
  challengeTitle: string;
  canEdit: boolean;
}

export interface LogProgressRequest {
  challengeId: number;
  amount: number;
  note?: string;
  loggedAt?: string;
}

export interface UpdateProgressRequest {
  amount?: number;
  note?: string;
  loggedAt?: string;
}

// Leaderboard types
export interface LeaderboardEntry {
  userId: number;
  displayName: string;
  totalProgress: number;
  entryCount: number;
  lastEntryDate?: string;
  rank: number;
}

export interface LeaderboardResponse {
  challengeId: number;
  challengeTitle: string;
  period: string;
  generatedAt: string;
  entries: LeaderboardEntry[];
  totalParticipants: number;
}

// Social interaction types
export interface Like {
  id: number;
  userId: number;
  challengeId: number;
  createdAt: string;
  user: User;
}

export interface Comment {
  id: number;
  userId: number;
  challengeId: number;
  content: string;
  createdAt: string;
  updatedAt?: string;
  user: User;
  canEdit: boolean;
}

export interface CreateCommentRequest {
  challengeId: number;
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
}

export interface ChallengeWithSocial extends Challenge {
  likes: Like[];
  comments: Comment[];
  likeCount: number;
  commentCount: number;
  isLikedByCurrentUser: boolean;
}

// API response types
export interface ApiError {
  title: string;
  detail: string;
  status: number;
  type: string;
  instance: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  totalCount: number;
  pageSize: number;
  currentPage: number;
  totalPages: number;
}