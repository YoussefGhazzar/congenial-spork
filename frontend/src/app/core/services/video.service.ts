/* Frontend service for video intelligence. */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LiveFrameResponse,
  VideoAssetView,
  VideoEvidenceView,
  VideoSummary,
} from '../models/video.model';

@Injectable({ providedIn: 'root' })
export class VideoService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/proctoring/video`;

  upload(sessionId: string, file: File): Observable<{
    id: string;
    session_id: string;
    status: string;
    duration_seconds: number | null;
    file_size_bytes: number;
    evidence: VideoEvidenceView[];
  }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<any>(
      `${this.apiUrl}/sessions/${sessionId}/videos`,
      form
    );
  }

  listVideos(sessionId?: string): Observable<{ assets: VideoAssetView[] }> {
    const params: Record<string, string> = {};
    if (sessionId) params['session_id'] = sessionId;
    return this.http.get<{ assets: VideoAssetView[] }>(`${this.apiUrl}/videos`, {
      params,
    });
  }

  evidence(videoId: string): Observable<{ evidence: VideoEvidenceView[] }> {
    return this.http.get<{ evidence: VideoEvidenceView[] }>(
      `${this.apiUrl}/videos/${videoId}/evidence`
    );
  }

  promote(evidenceId: string): Observable<{ evidence_id: string; incident_id: string; status: string; note: string }> {
    return this.http.post<any>(
      `${this.apiUrl}/evidence/${evidenceId}/promote`,
      {}
    );
  }

  summary(videoId: string): Observable<VideoSummary> {
    return this.http.get<VideoSummary>(`${this.apiUrl}/videos/${videoId}/summary`);
  }

  sessionSummary(sessionId: string): Observable<VideoSummary> {
    return this.http.get<VideoSummary>(
      `${this.apiUrl}/sessions/${sessionId}/summary`
    );
  }

  analyzeFrame(sessionId: string, frame: Blob): Observable<LiveFrameResponse> {
    const form = new FormData();
    form.append('file', frame, 'camera-frame.jpg');
    return this.http.post<LiveFrameResponse>(
      `${this.apiUrl}/sessions/${sessionId}/frames/analyze`,
      form
    );
  }

  alertStreamUrl(token: string, sessionId?: string): string {
    const wsBase = environment.apiUrl.replace(/^http/, 'ws');
    const params = new URLSearchParams({ token });
    if (sessionId) params.set('session_id', sessionId);
    return `${wsBase}/proctoring/video/ws/alerts?${params.toString()}`;
  }
}
