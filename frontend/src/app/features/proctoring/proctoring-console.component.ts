/* Proctoring review console: incident queue, human review, session report.

Ethical guardrails visible in the UI: incidents carry a seat label but no
student identity; the only decisions are Confirmer / Rejeter with a comment;
nothing sanctions or scores a student.
*/
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ProctoringService } from '../../core/services/proctoring.service';
import { ExamsService } from '../../core/services/exams.service';
import { VideoService } from '../../core/services/video.service';
import { Exam } from '../../core/models/exam.model';
import { ProctoringIncident, SessionReport } from '../../core/models/proctoring.model';
import { VideoAssetView, VideoEvidenceView } from '../../core/models/video.model';

@Component({
  selector: 'app-proctoring-console',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Console de surveillance</h1>
        <p class="text-slate-600 text-sm mb-2">
          Le système observe et signale — il ne condamne jamais. Chaque incident porte une étiquette de place,
          jamais une identité d'étudiant. La décision reste humaine et tracée.
        </p>
        <p class="text-xs text-slate-500">
          Indices non biométriques uniquement : seconde présence, silhouette attendue absente,
          inactivité prolongée, occlusion de place. Aucune reconnaissance faciale.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="proctoring-error">{{ error() }}</div>
      }

      <!-- Filters -->
      <div class="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Statut</label>
          <select [value]="statusFilter()" (change)="onStatusFilter($any($event.target).value)" class="border rounded px-3 py-2 text-sm">
            <option value="pending">En attente</option>
            <option value="confirmed">Confirmés</option>
            <option value="dismissed">Rejetés</option>
            <option value="">Tous</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Examen</label>
          <select [value]="examFilter()" (change)="onExamFilter($any($event.target).value)" class="border rounded px-3 py-2 text-sm">
            <option value="">Tous</option>
            @for (exam of exams(); track exam.id) {
              <option [value]="exam.id">{{ exam.title }}</option>
            }
          </select>
        </div>
        <span class="text-sm text-slate-500">{{ incidents().length }} incident(s) affiché(s)</span>
      </div>

      <!-- Incident queue -->
      <div class="bg-white rounded shadow overflow-x-auto" data-testid="incident-queue">
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Type</th>
              <th class="px-4 py-2">Gravité</th>
              <th class="px-4 py-2">Confiance</th>
              <th class="px-4 py-2">Salle / place</th>
              <th class="px-4 py-2">Examen</th>
              <th class="px-4 py-2">Fragment</th>
              <th class="px-4 py-2">Statut</th>
              <th class="px-4 py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (incident of incidents(); track incident.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2">{{ incident.type }}</td>
                <td class="px-4 py-2 capitalize">{{ incident.severity }}</td>
                <td class="px-4 py-2">{{ incident.confidence !== null ? incident.confidence : '—' }}</td>
                <td class="px-4 py-2">{{ incident.room_code }} / {{ incident.seat_label }}</td>
                <td class="px-4 py-2">{{ incident.exam_title || '—' }}</td>
                <td class="px-4 py-2 text-xs text-slate-500">{{ incident.clip_ref }}</td>
                <td class="px-4 py-2">
                  <span
                    class="px-2 py-0.5 rounded text-xs font-semibold"
                    [ngClass]="statusClass(incident.status)"
                  >{{ incident.status }}</span>
                </td>
                <td class="px-4 py-2">
                  @if (incident.status === 'pending') {
                    <button
                      (click)="selectIncident(incident)"
                      class="text-blue-600 hover:underline"
                    >
                      Examiner
                    </button>
                  } @else if (incident.decision_comment) {
                    <span class="text-xs text-slate-500">{{ incident.decision_comment }}</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">Aucun incident.</td></tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Review form for the selected incident -->
      @if (selected(); as incident) {
        <section class="bg-white rounded shadow p-4 border-l-4 border-amber-400" data-testid="review-form">
          <h2 class="text-lg font-semibold mb-2">Examen de l'incident — {{ incident.type }}</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm mb-4">
            <p><strong>Salle / place :</strong> {{ incident.room_code }} / {{ incident.seat_label }}</p>
            <p><strong>Confiance :</strong> {{ incident.confidence }}</p>
            <p><strong>Gravité :</strong> {{ incident.severity }}</p>
            <p><strong>Fragment :</strong> {{ incident.clip_ref }}</p>
          </div>

          <p class="text-sm text-slate-600 mb-4">
            Le système ne produit aucun verdict automatique : confirmez ou rejetez cet indice
            avec un commentaire motivé.
          </p>

          <form [formGroup]="reviewForm" (ngSubmit)="submitReview()" class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Décision (humaine)</label>
              <select formControlName="decision" class="w-full border rounded px-3 py-2">
                <option value="confirmed">Confirmer</option>
                <option value="dismissed">Rejeter</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Commentaire motivé (obligatoire)</label>
              <textarea
                formControlName="comment"
                rows="2"
                class="w-full border rounded px-3 py-2"
                placeholder="Ex. : deux silhouettes visibles sur le clip de référence."
              ></textarea>
            </div>
            @if (reviewError()) {
              <p class="text-sm text-red-600">{{ reviewError() }}</p>
            }
            <div class="flex gap-2">
              <button
                type="submit"
                [disabled]="reviewForm.invalid || reviewing()"
                class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
              >
                {{ reviewing() ? 'Enregistrement…' : 'Enregistrer la décision' }}
              </button>
              <button
                type="button"
                (click)="selected.set(null)"
                class="text-slate-600 hover:underline"
              >
                Annuler
              </button>
            </div>
          </form>
        </section>
      }

      <!-- Video intelligence (M4): upload, timeline, promotion -->
      <section class="bg-white rounded shadow p-4 space-y-4" data-testid="video-panel">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold">Analyse vidéo d'examen (enregistrée)</h2>
          <span class="text-xs text-slate-500">indicateurs non biométriques — décision humaine requise</span>
        </div>

        <div class="flex flex-wrap gap-3 items-center">
          <input type="file" accept=".mp4,.avi,.mov,.mkv,.webm" (change)="onVideoSelected($event)" class="text-sm border rounded px-3 py-2" data-testid="video-upload-input" />
          <button (click)="uploadVideo()" [disabled]="!selectedFile() || uploading()" class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50">
            {{ uploading() ? 'Analyse…' : 'Téléverser la vidéo' }}
          </button>
        </div>
        @if (videoError()) {
          <p class="text-sm text-red-600">{{ videoError() }}</p>
        }

        @if (videos().length) {
          <div class="flex flex-wrap gap-2">
            @for (video of videos(); track video.id) {
              <button (click)="selectVideo(video)" class="text-xs px-3 py-1 rounded border" [ngClass]="selectedVideo()?.id === video.id ? 'border-blue-500 bg-blue-50' : 'border-slate-300'">
                {{ video.created_at | date:'short' }} · {{ video.status }}
              </button>
            }
          </div>
        }

        @if (videoEvidence().length) {
          <div class="space-y-2" data-testid="evidence-timeline">
            @for (ev of videoEvidence(); track ev.id) {
              <div class="border rounded p-3 text-sm flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span class="font-medium">{{ ev.timestamp_label }}</span>
                  <span class="text-xs text-slate-500 ml-2">{{ ev.detector }} · confiance {{ ev.confidence }}</span>
                </div>
                @if (ev.incident_id) {
                  <span class="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800">incident créé</span>
                } @else {
                  <button (click)="promote(ev)" class="text-blue-600 hover:underline text-sm">Créer un incident (avis humain)</button>
                }
              </div>
            }
          </div>
        }
      </section>

      <!-- Session report -->
      @if (report(); as r) {
        <section class="bg-white rounded shadow p-4" data-testid="session-report">
          <h2 class="text-lg font-semibold mb-2">Rapport de session — {{ r.exam_title }}</h2>
          <p class="text-xs text-slate-500 mb-3">{{ r.privacy }}</p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <h3 class="font-medium text-slate-700 mb-2">Par type d'indice</h3>
              <ul class="text-sm text-slate-700">
                @for (entry of entries(r.by_type); track entry[0]) {
                  <li>{{ entry[0] }} : {{ entry[1] }}</li>
                }
              </ul>
            </div>
            <div>
              <h3 class="font-medium text-slate-700 mb-2">Par salle</h3>
              <ul class="text-sm text-slate-700">
                @for (entry of entries(r.by_room); track entry[0]) {
                  <li>{{ entry[0] }} : {{ entry[1] }}</li>
                }
              </ul>
            </div>
            <div>
              <h3 class="font-medium text-slate-700 mb-2">Par statut</h3>
              <ul class="text-sm text-slate-700">
                @for (entry of entries(r.by_status); track entry[0]) {
                  <li>{{ entry[0] }} : {{ entry[1] }}</li>
                }
              </ul>
            </div>
          </div>
          <p class="text-sm text-slate-600 mt-3">
            {{ r.total_incidents }} incident(s) sur {{ r.sessions }} session(s) de surveillance.
          </p>
        </section>
      }
    </div>
  `,
})
export class ProctoringConsoleComponent implements OnInit {
  private proctoringService = inject(ProctoringService);
  private examsService = inject(ExamsService);
  private videoService = inject(VideoService);
  private fb = inject(FormBuilder);

  readonly incidents = signal<ProctoringIncident[]>([]);
  readonly sessions = signal<any[]>([]);
  readonly exams = signal<Exam[]>([]);
  readonly selected = signal<ProctoringIncident | null>(null);
  readonly report = signal<SessionReport | null>(null);
  readonly statusFilter = signal('pending');
  readonly examFilter = signal('');
  readonly loading = signal(false);
  readonly reviewing = signal(false);
  readonly error = signal('');
  readonly reviewError = signal('');
  // Video intelligence (M4)
  readonly videos = signal<VideoAssetView[]>([]);
  readonly videoEvidence = signal<VideoEvidenceView[]>([]);
  readonly selectedVideo = signal<VideoAssetView | null>(null);
  readonly uploading = signal(false);
  readonly videoError = signal('');

  reviewForm = this.fb.group({
    decision: 'confirmed',
    comment: '',
  });

  ngOnInit(): void {
    this.proctoringService.listSessions().subscribe({
      next: (sessions) => this.sessions.set(sessions),
    });
    this.examsService.listExams().subscribe({
      next: (exams) => this.exams.set(exams),
    });
    this.videoService.listVideos().subscribe({
      next: (body) => this.videos.set(body.assets),
    });
    this.loadIncidents();
    // Load the report for the first exam by default.
    this.examsService.listExams().subscribe({
      next: (exams) => {
        if (exams.length) {
          this.proctoringService.sessionReport(exams[0].id).subscribe({
            next: (r) => this.report.set(r),
          });
        }
      },
    });
  }

  loadIncidents(): void {
    this.loading.set(true);
    this.proctoringService
      .listIncidents({
        status: this.statusFilter() || undefined,
        exam_id: this.examFilter() || undefined,
      })
      .subscribe({
        next: (body) => {
          this.incidents.set(body.items);
          this.loading.set(false);
        },
        error: () => {
          this.error.set("Impossible de charger la file d'incidents.");
          this.loading.set(false);
        },
      });
  }

  onStatusFilter(value: string): void {
    this.statusFilter.set(value);
    this.loadIncidents();
  }

  onExamFilter(value: string): void {
    this.examFilter.set(value);
    this.loadIncidents();
    if (value) {
      this.proctoringService.sessionReport(value).subscribe({
        next: (r) => this.report.set(r),
      });
    }
  }

  selectIncident(incident: ProctoringIncident): void {
    this.selected.set(incident);
    this.reviewError.set('');
    this.reviewForm.reset({ decision: 'confirmed', comment: '' });
  }

  submitReview(): void {
    const incident = this.selected();
    if (!incident) return;
    const decision = this.reviewForm.value.decision as 'confirmed' | 'dismissed';
    const comment = (this.reviewForm.value.comment || '').trim();
    if (!comment) {
      this.reviewError.set('Un commentaire motivé est obligatoire.');
      return;
    }
    this.reviewing.set(true);
    this.proctoringService.review(incident.id, { decision, comment }).subscribe({
      next: () => {
        this.reviewing.set(false);
        this.selected.set(null);
        this.loadIncidents();
        if (this.examFilter()) {
          this.proctoringService
            .sessionReport(this.examFilter())
            .subscribe((r) => this.report.set(r));
        }
      },
      error: () => {
        this.reviewing.set(false);
        this.reviewError.set("L'enregistrement de la décision a échoué.");
      },
    });
  }

  entries(record: Record<string, number>): Array<[string, number]> {
    return Object.entries(record);
  }

  // ----- Video intelligence (M4) -----
  readonly selectedFile = signal<File | null>(null);

  onVideoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  uploadVideo(): void {
    const file = this.selectedFile();
    const session = this.sessions()[0];
    if (!file || !session) {
      this.videoError.set('Aucune session de surveillance disponible pour le dépôt.');
      return;
    }
    this.uploading.set(true);
    this.videoError.set('');
    this.videoService.upload(session.id, file).subscribe({
      next: (body) => {
        this.uploading.set(false);
        this.selectedFile.set(null);
        this.loadVideos();
        this.selectVideo({ id: body.id } as VideoAssetView);
      },
      error: (err) => {
        this.uploading.set(false);
        const code = err?.error?.error?.code;
        this.videoError.set(
          code === 'VIDEO_TYPE_NOT_ALLOWED' ? 'Format vidéo non autorisé.'
            : code === 'VIDEO_TOO_LARGE' ? 'Vidéo trop volumineuse (200 Mo max).'
            : 'Le dépôt a échoué.'
        );
      },
    });
  }

  loadVideos(): void {
    this.videoService.listVideos().subscribe({
      next: (body) => {
        this.videos.set(body.assets);
        if (!this.selectedVideo() && body.assets.length) {
          this.selectVideo(body.assets[0]);
        }
      },
    });
  }

  selectVideo(video: VideoAssetView): void {
    this.selectedVideo.set(video);
    this.videoService.evidence(video.id).subscribe({
      next: (body) => this.videoEvidence.set(body.evidence),
    });
  }

  promote(ev: VideoEvidenceView): void {
    this.videoService.promote(ev.id).subscribe({
      next: () => this.loadIncidents(),
    });
  }

  statusClass(status: string): string {
    if (status === 'pending') return 'bg-amber-100 text-amber-800';
    if (status === 'confirmed') return 'bg-blue-100 text-blue-800';
    return 'bg-slate-100 text-slate-600';
  }
}
