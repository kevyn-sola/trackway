import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Roadmap, RoadmapItem, RoadmapItemRequest, RoadmapRequest, SharedLink, SharedLinkRequest } from '../../models/roadmap.model';

@Injectable({ providedIn: 'root' })
export class RoadmapService {
  private url = `${environment.apiUrl}/roadmaps`;

  constructor(private http: HttpClient) {}

  getRoadmaps(): Observable<Roadmap[]> {
    return this.http.get<Roadmap[]>(this.url);
  }

  getRoadmap(id: number): Observable<Roadmap> {
    return this.http.get<Roadmap>(`${this.url}/${id}`);
  }

  createRoadmap(request: RoadmapRequest): Observable<Roadmap> {
    return this.http.post<Roadmap>(this.url, request);
  }

  updateRoadmap(id: number, request: RoadmapRequest): Observable<Roadmap> {
    return this.http.put<Roadmap>(`${this.url}/${id}`, request);
  }

  deleteRoadmap(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  // Items
  addItem(roadmapId: number, request: RoadmapItemRequest): Observable<RoadmapItem> {
    return this.http.post<RoadmapItem>(`${this.url}/${roadmapId}/items`, request);
  }

  updateItem(itemId: number, request: RoadmapItemRequest): Observable<RoadmapItem> {
    return this.http.put<RoadmapItem>(`${this.url}/items/${itemId}`, request);
  }

  deleteItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/items/${itemId}`);
  }

  reorderItems(roadmapId: number, itemIds: number[]): Observable<RoadmapItem[]> {
    return this.http.put<RoadmapItem[]>(`${this.url}/${roadmapId}/items/reorder`, itemIds);
  }

  // Task linking
  linkTasks(itemId: number, taskIds: number[]): Observable<RoadmapItem> {
    return this.http.put<RoadmapItem>(`${this.url}/items/${itemId}/tasks`, { taskIds });
  }

  unlinkTask(itemId: number, taskId: number): Observable<RoadmapItem> {
    return this.http.delete<RoadmapItem>(`${this.url}/items/${itemId}/tasks/${taskId}`);
  }

  // Shared links
  getSharedLinks(roadmapId: number): Observable<SharedLink[]> {
    return this.http.get<SharedLink[]>(`${this.url}/${roadmapId}/shared-links`);
  }

  createSharedLink(roadmapId: number, request: SharedLinkRequest): Observable<SharedLink> {
    return this.http.post<SharedLink>(`${this.url}/${roadmapId}/shared-links`, request);
  }

  revokeSharedLink(roadmapId: number, linkId: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${roadmapId}/shared-links/${linkId}/revoke`, {});
  }

  deleteSharedLink(roadmapId: number, linkId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${roadmapId}/shared-links/${linkId}`);
  }

  // Public shared roadmap access
  getSharedRoadmap(token: string, password?: string): Observable<any> {
    let url = `${environment.apiUrl}/shared/roadmap/${token}`;
    if (password) {
      url += `?password=${encodeURIComponent(password)}`;
    }
    return this.http.get<any>(url);
  }

  accessSharedRoadmap(token: string, password: string): Observable<Roadmap> {
    return this.http.post<Roadmap>(`${environment.apiUrl}/shared/roadmap/${token}`, { password });
  }
}
