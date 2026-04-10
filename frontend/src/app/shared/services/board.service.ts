import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActivityLog, Board, BoardColumn, BoardRequest, ColumnRequest,
  Label, LabelRequest, TaskItem, TaskMoveRequest, TaskRequest
} from '../../models/board.model';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private url = `${environment.apiUrl}/boards`;

  constructor(private http: HttpClient) {}

  // Boards
  getBoards(): Observable<Board[]> {
    return this.http.get<Board[]>(this.url);
  }

  getBoard(id: number): Observable<Board> {
    return this.http.get<Board>(`${this.url}/${id}`);
  }

  createBoard(request: BoardRequest): Observable<Board> {
    return this.http.post<Board>(this.url, request);
  }

  updateBoard(id: number, request: BoardRequest): Observable<Board> {
    return this.http.put<Board>(`${this.url}/${id}`, request);
  }

  deleteBoard(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  // Columns
  addColumn(boardId: number, request: ColumnRequest): Observable<BoardColumn> {
    return this.http.post<BoardColumn>(`${this.url}/${boardId}/columns`, request);
  }

  updateColumn(columnId: number, request: ColumnRequest): Observable<BoardColumn> {
    return this.http.put<BoardColumn>(`${this.url}/columns/${columnId}`, request);
  }

  deleteColumn(columnId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/columns/${columnId}`);
  }

  reorderColumns(boardId: number, columnIds: number[]): Observable<BoardColumn[]> {
    return this.http.put<BoardColumn[]>(`${this.url}/${boardId}/columns/reorder`, { columnIds });
  }

  // Tasks
  createTask(boardId: number, request: TaskRequest): Observable<TaskItem> {
    return this.http.post<TaskItem>(`${this.url}/${boardId}/tasks`, request);
  }

  updateTask(boardId: number, taskId: number, request: TaskRequest): Observable<TaskItem> {
    return this.http.put<TaskItem>(`${this.url}/${boardId}/tasks/${taskId}`, request);
  }

  moveTask(boardId: number, taskId: number, request: TaskMoveRequest): Observable<TaskItem> {
    return this.http.put<TaskItem>(`${this.url}/${boardId}/tasks/${taskId}/move`, request);
  }

  deleteTask(boardId: number, taskId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${boardId}/tasks/${taskId}`);
  }

  // Labels
  getLabels(boardId: number): Observable<Label[]> {
    return this.http.get<Label[]>(`${this.url}/${boardId}/labels`);
  }

  createLabel(boardId: number, request: LabelRequest): Observable<Label> {
    return this.http.post<Label>(`${this.url}/${boardId}/labels`, request);
  }

  deleteLabel(labelId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/labels/${labelId}`);
  }

  // Activity
  getActivity(boardId: number, type?: string, userId?: number, limit = 50): Observable<ActivityLog[]> {
    let url = `${this.url}/${boardId}/activity?limit=${limit}`;
    if (type) url += `&type=${type}`;
    if (userId) url += `&userId=${userId}`;
    return this.http.get<ActivityLog[]>(url);
  }
}
