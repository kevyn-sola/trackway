import { User } from './user.model';
import { RoadmapItemCategory } from './roadmap.model';

export enum Priority {
  BASSE = 'BASSE',
  MOYENNE = 'MOYENNE',
  HAUTE = 'HAUTE',
  CRITIQUE = 'CRITIQUE'
}

export interface Label {
  id: number;
  name: string;
  color: string;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  category: RoadmapItemCategory | null;
  position: number;
  columnId: number;
  dueDate: string | null;
  assignees: User[];
  labels: Label[];
  createdAt: string;
}

export interface BoardColumn {
  id: number;
  name: string;
  position: number;
  wipLimit: number | null;
  tasks: TaskItem[];
}

export interface Board {
  id: number;
  name: string;
  description: string;
  logo: string | null;
  category: string | null;
  owner: User;
  members: User[];
  columns: BoardColumn[];
  linkedRoadmapId: number | null;
  taskCount?: number;
  createdAt: string;
}

export interface BoardRequest {
  name: string;
  description: string;
  logo?: string;
  category?: string;
  memberIds?: number[];
  createLinkedRoadmap?: boolean;
  clientName?: string;
  roadmapDescription?: string;
}

export interface ColumnRequest {
  name: string;
  wipLimit?: number | null;
}

export interface TaskRequest {
  title: string;
  description: string;
  priority: Priority;
  category?: RoadmapItemCategory | null;
  columnId: number;
  dueDate?: string | null;
  assigneeIds?: number[];
  labelIds?: number[];
}

export interface TaskMoveRequest {
  columnId: number;
  position: number;
}

export interface LabelRequest {
  name: string;
  color: string;
}

export interface ActivityLog {
  id: number;
  type: string;
  description: string;
  taskId: number | null;
  taskTitle: string | null;
  userFirstName: string;
  userLastName: string;
  userId: number;
  createdAt: string;
}

export interface Notification {
  id: number;
  type: string;
  message: string;
  boardId: number | null;
  boardName: string | null;
  taskId: number | null;
  taskTitle: string | null;
  actorFirstName: string;
  actorLastName: string;
  read: boolean;
  createdAt: string;
}
