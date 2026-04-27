import { User } from './user.model';

export enum RoadmapItemStatus {
  PLANIFIE = 'PLANIFIE',
  EN_COURS = 'EN_COURS',
  LIVRE = 'LIVRE'
}

export enum RoadmapItemCategory {
  FONCTIONNALITE = 'FONCTIONNALITE',
  AMELIORATION = 'AMELIORATION',
  CORRECTIF = 'CORRECTIF'
}

export interface LinkedTaskInfo {
  id: number;
  title: string;
  columnName: string;
}

export interface RoadmapItem {
  id: number;
  title: string;
  description: string;
  category: RoadmapItemCategory;
  status: RoadmapItemStatus;
  position: number;
  startDate: string | null;
  endDate: string | null;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
  linkedTasks: LinkedTaskInfo[];
}

export interface Roadmap {
  id: number;
  clientName: string;
  clientLogo: string | null;
  description: string;
  category?: string;
  owner: User;
  items: RoadmapItem[];
  linkedBoardId: number | null;
  linkedBoardName: string | null;
  itemCount?: number;
  createdAt: string;
}

export interface RoadmapRequest {
  clientName: string;
  clientLogo?: string;
  description?: string;
  category?: string;
}

export interface RoadmapItemRequest {
  title: string;
  description?: string;
  category: RoadmapItemCategory;
  status: RoadmapItemStatus;
  startDate?: string | null;
  endDate?: string | null;
}

export interface SharedLink {
  id: number;
  token: string;
  roadmapId: number;
  expiresAt: string | null;
  hasPassword: boolean;
  active: boolean;
  createdAt: string;
}

export interface SharedLinkRequest {
  expiresAt?: string | null;
  password?: string;
}
