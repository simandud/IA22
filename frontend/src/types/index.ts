export enum IndustryCategory {
  TECHNOLOGY = 'TECHNOLOGY',
  HEALTHCARE = 'HEALTHCARE',
  FINANCE = 'FINANCE',
  EDUCATION = 'EDUCATION',
  ECOMMERCE = 'ECOMMERCE',
  SAAS = 'SAAS',
  MARKETPLACE = 'MARKETPLACE',
  SOCIAL = 'SOCIAL',
  GAMING = 'GAMING',
  ENTERPRISE = 'ENTERPRISE',
  CONSUMER = 'CONSUMER',
  B2B = 'B2B',
  B2C = 'B2C',
  FINTECH = 'FINTECH',
  EDTECH = 'EDTECH',
  PROPTECH = 'PROPTECH',
  FOODTECH = 'FOODTECH',
  CLEANTECH = 'CLEANTECH',
  BIOTECH = 'BIOTECH',
  AI_ML = 'AI_ML',
  BLOCKCHAIN = 'BLOCKCHAIN',
  IOT = 'IOT',
  CYBERSECURITY = 'CYBERSECURITY',
  OTHER = 'OTHER'
}

export enum StartupStatus {
  DRAFT = 'DRAFT',
  GENERATING = 'GENERATING',
  COMPLETED = 'COMPLETED',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export enum SubscriptionTier {
  FREE = 'FREE',
  BASIC = 'BASIC',
  PRO = 'PRO',
  ENTERPRISE = 'ENTERPRISE'
}

export interface Startup {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  status: StartupStatus;
  industry: IndustryCategory;
  targetMarket: string[];
  problemStatement: string;
  solution: string;
  userInterests: string[];
  budget?: number;
  goals: string[];
  businessModel?: any;
  branding?: any;
  pitchDeck?: any;
  financials?: any;
  landingPage?: any;
  mvpRoadmap?: any;
  marketingPlan?: any;
  views: number;
  likes: number;
  isPublic: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  industry?: IndustryCategory;
  content: any;
  preview?: string;
  price: number;
  currency: string;
  downloads: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isApproved: boolean;
  author: {
    id: string;
    username: string;
    avatar?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: any;
  createdAt: string;
}
