import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification } from '../../models/board.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private url = `${environment.apiUrl}/notifications`;
  private unreadCountSubject = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(private http: HttpClient) {}

  getNotifications(limit = 50): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.url}?limit=${limit}`);
  }

  refreshUnreadCount(): void {
    this.http.get<{ count: number }>(`${this.url}/unread-count`).subscribe({
      next: (res) => this.unreadCountSubject.next(res.count),
      error: () => {}
    });
  }

  markAsRead(id: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/read`, {});
  }

  markAllAsRead(): Observable<void> {
    return this.http.put<void>(`${this.url}/read-all`, {});
  }
}
