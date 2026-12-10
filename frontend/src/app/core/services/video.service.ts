/* Frontend service for video intelligence. */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { VideoAssetView, VideoEvidenceView } from '../models/video.model';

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
}
