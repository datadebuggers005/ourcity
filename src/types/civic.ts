export type NavScreen =
  | 'home'
  | 'landing'
  | 'feed'
  | 'live-map'
  | 'report-issue'
  | 'ai-analyzer'
  | 'status'
  | 'sos-dispatcher'
  | 'volunteer-hub'
  | 'admin-console'
  | 'cities-hub'
  | 'notifications'
  | 'profile'
  | 'onboarding'
  | 'login'
  | 'register';

export type UserRole = 'citizen' | 'admin';

export type CityName = 'Mumbai' | 'Pune' | 'New Delhi' | 'Bengaluru';

export type IssueCategory =
  | 'Water'
  | 'Potholes'
  | 'Fires'
  | 'Lighting'
  | 'Waste'
  | 'Drainage'
  | 'Road'
  | 'Electricity'
  | 'Women Safety'
  | 'Traffic'
  | 'Transportation';

export type TicketStatus =
  | 'Submitted'
  | 'In Progress'
  | 'Dispatched'
  | 'Under Review'
  | 'Resolved';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface PriorityLogItem {
  id: string;
  title: string;
  urgencyLabel: 'Urgent' | 'Active' | 'Critical';
  category: string;
  categoryIcon: string;
  aiConfidence: number;
  status: string;
  upvotes: number;
  timeAgo: string;
  upvoted?: boolean;
}

export interface FeedComment {
  id: string;
  author: string;
  timeAgo: string;
  text: string;
}

export interface FeedPost {
  id: string;
  author: string;
  authorBadge?: string;
  authorRole?: string;
  anonymous?: boolean;
  avatarUrl: string;
  avatarVerifiedIcon?: 'verified' | 'shield';
  ward?: string;
  location: string;
  locationUrl?: string;
  timeAgo: string;
  statusLabel: string;
  statusTone: 'primary' | 'secondary' | 'tertiary' | 'neutral';
  category:
    | 'Water'
    | 'Potholes'
    | 'Fires'
    | 'Lighting'
    | 'Waste'
    | 'Women Safety'
    | 'Traffic'
    | 'Transportation';
  description: string;
  imageUrl: string;
  imageAlt: string;
  aiOverlayIcon: string;
  aiOverlayText: string;
  pinLabel?: string;
  upvotes: number;
  comments: FeedComment[];
  departmentLabel: string;
  departmentIcon?: string;
  liked?: boolean;
}

export interface MapIncident {
  id: string;
  title: string;
  subtitle: string;
  category: 'Water' | 'Potholes' | 'Fires';
  categoryBadge: string;
  distance: string;
  aiConfidence: number;
  statusLabel: string;
  footerLabel: string;
  footerIcon: string;
  pinTop: string;
  pinLeft: string;
  pinLabel: string;
  tone: 'primary' | 'secondary' | 'error';
  aiVerified: boolean;
}

export interface TimelineEvent {
  label: string;
  timestamp: string;
  tone: 'primary' | 'tertiary' | 'outline';
}

export interface CivicTicket {
  id: string;
  ticketCode: string;
  title: string;
  subtitle: string;
  category: IssueCategory;
  ward: string;
  location?: string;
  locationUrl?: string;
  distance: string;
  department: string;
  dateLabel: string;
  aiConfidence: number;
  citizenId: string;
  assignee: string;
  assigneeAvatar?: string;
  status: TicketStatus;
  severity: SeverityLevel;
  progressPercent?: number;
  anonymous?: boolean;
  imageUrl?: string;
  imageMeta?: string;
  timeline?: TimelineEvent[];
}

export interface Jurisdiction {
  id: string;
  zoneName: string;
  deskName: string;
  activeReports: number;
  status: 'verified' | 'sos' | 'pending';
  icon: string;
  city: CityName;
}

export interface NotificationItem {
  id: string;
  title: string;
  location: string;
  category: 'Water' | 'Potholes' | 'Fires';
  timeAgo: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'error';
  badgeLeft: string;
  badgeRight?: string;
  unread: boolean;
  targetScreen: 'live-map' | 'status';
  ticketId?: string;
  ticketCode?: string;
  targetCitizenId?: string;
  feedbackSubmitted?: boolean;
}

export type VolunteerTopic = 'Idea' | 'Opinion' | 'Volunteer Help' | 'Problem Discussion';

export interface VolunteerMessage {
  id: string;
  ownerId?: string;
  author: string;
  citizenId: string;
  role: UserRole;
  city: CityName;
  ward: string;
  topic: VolunteerTopic;
  text: string;
  upvotes: number;
  timeAgo: string;
  liked?: boolean;
}

export interface TicketFeedback {
  id: string;
  ticketId: string;
  ticketCode: string;
  ticketTitle: string;
  citizenId: string;
  authorName: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAtLabel: string;
}

export interface UserProfile {
  name: string;
  citizenId: string;
  ward: string;
  city: CityName;
  role: UserRole;
  avatarUrl: string;
  complaintsCount: number;
  points: number;
  badgesCount: number;
  adminVolunteerPoints: number;
}

export interface AIAnalysisResult {
  category: string;
  hazardTitle: string;
  confidence: number;
  severity: SeverityLevel;
  measurement: string;
  department: string;
  summary: string;
  recommendedAction: string;
  estimatedResponseTime: string;
}
