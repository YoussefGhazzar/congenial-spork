/* Video intelligence models. */
export interface VideoEvidenceView {
  id: string;
  video_id: string;
  incident_id: string | null;
  timestamp_seconds: number;
  timestamp_label: string;
  detector: 'optical_flow_shift' | 'second_presence' | string;
  confidence: number;
  has_snapshot: boolean;
  metadata: Record<string, unknown>;
}

export interface VideoAssetView {
  id: string;
  session_id: string | null;
  exam_id: string | null;
  file_size_bytes: number;
  duration_seconds: number | null;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  error_message: string | null;
  created_at: string;
}
