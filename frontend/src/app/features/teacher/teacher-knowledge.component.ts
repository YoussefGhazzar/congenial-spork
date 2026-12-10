/* Teacher: course knowledge base — upload documents, monitor ingestion, retry failures. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LearningService } from '../../core/services/learning.service';
import { KnowledgeService } from '../../core/services/knowledge.service';
import { Course } from '../../core/models/learning.model';
import { KnowledgeDocument } from '../../core/models/knowledge.model';

@Component({
  selector: 'app-teacher-knowledge',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Base de connaissances du cours</h1>
        <p class="text-slate-600 text-sm">
          Téléversez les supports de cours (PDF, TXT, MD ≤ 20 Mo) : ils sont découpés en passages
          (algorithme RAGFlow), indexés par embeddings, et servent de sources citées aux réponses des étudiants.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="knowledge-error">{{ error() }}</div>
      }

      <!-- Course picker -->
      <div class="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Cours</label>
          <select [value]="selectedCourseId()" (change)="onCourseChange($any($event.target).value)" class="border rounded px-3 py-2 text-sm">
            @for (course of courses(); track course.id) {
              <option [value]="course.id">{{ course.code }} — {{ course.title }}</option>
            }
          </select>
        </div>
        <span class="text-sm text-slate-500">{{ documents().length }} document(s)</span>
      </div>

      <!-- Upload -->
      <div class="bg-white rounded shadow p-4" data-testid="upload-form">
        <label class="block text-sm font-medium text-slate-700 mb-2">Nouveau document</label>
        <div class="flex flex-wrap gap-3 items-center">
          <input
            type="file"
            accept=".pdf,.txt,.md"
            (change)="onFileSelected($event)"
            class="text-sm border rounded px-3 py-2"
          />
          <button
            (click)="upload()"
            [disabled]="!selectedFile() || uploading()"
            class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
          >
            {{ uploading() ? 'Téléversement + ingestion…' : 'Téléverser et indexer' }}
          </button>
        </div>
        <p class="text-xs text-slate-500 mt-2">
          Validation : type et taille contrôlés ; empreinte SHA-256 enregistrée ; traitement asynchrone tracé.
        </p>
      </div>

      <!-- Documents -->
      <div class="bg-white rounded shadow overflow-x-auto" data-testid="document-list">
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Titre</th>
              <th class="px-4 py-2">Type</th>
              <th class="px-4 py-2">Taille</th>
              <th class="px-4 py-2">Passages</th>
              <th class="px-4 py-2">Statut</th>
              <th class="px-4 py-2">Job</th>
              <th class="px-4 py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (doc of documents(); track doc.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2">{{ doc.title }}</td>
                <td class="px-4 py-2 uppercase">{{ doc.file_type }}</td>
                <td class="px-4 py-2">{{ doc.file_size_bytes / 1024 | number:'1.0-0' }} Ko</td>
                <td class="px-4 py-2">{{ doc.chunk_count }}</td>
                <td class="px-4 py-2">
                  <span class="px-2 py-0.5 rounded text-xs font-semibold" [ngClass]="statusClass(doc.status)">{{ doc.status }}</span>
                </td>
                <td class="px-4 py-2 text-xs text-slate-500">
                  {{ doc.job?.status }}{{ doc.job?.attempts ? ' (' + doc.job?.attempts + ' essai(s))' : '' }}
                  @if (doc.job?.error_message) {
                    <div class="text-red-500 max-w-xs truncate" [title]="doc.job?.error_message">{{ doc.job?.error_message }}</div>
                  }
                </td>
                <td class="px-4 py-2">
                  @if (doc.status === 'failed') {
                    <button (click)="reingest(doc)" class="text-blue-600 hover:underline text-sm">Réessayer</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">Aucun document indexé pour ce cours.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TeacherKnowledgeComponent implements OnInit {
  private learningService = inject(LearningService);
  private knowledgeService = inject(KnowledgeService);

  readonly courses = signal<Course[]>([]);
  readonly selectedCourseId = signal('');
  readonly documents = signal<KnowledgeDocument[]>([]);
  readonly selectedFile = signal<File | null>(null);
  readonly uploading = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.learningService.listCourses().subscribe((courses) => {
      this.courses.set(courses);
      if (courses.length) {
        this.selectedCourseId.set(courses[0].id);
        this.loadDocuments();
      }
    });
  }

  onCourseChange(courseId: string): void {
    this.selectedCourseId.set(courseId);
    this.loadDocuments();
  }

  loadDocuments(): void {
    const courseId = this.selectedCourseId();
    if (!courseId) return;
    this.knowledgeService.listDocuments(courseId).subscribe({
      next: (body) => this.documents.set(body.items),
      error: () => this.error.set('Impossible de charger les documents.'),
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  upload(): void {
    const file = this.selectedFile();
    const courseId = this.selectedCourseId();
    if (!file || !courseId) return;
    this.uploading.set(true);
    this.error.set('');
    this.knowledgeService.uploadDocument(courseId, file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.selectedFile.set(null);
        this.loadDocuments();
      },
      error: (err) => {
        this.uploading.set(false);
        const code = err?.error?.error?.code;
        this.error.set(
          code === 'FILE_TYPE_NOT_ALLOWED'
            ? 'Type de fichier non autorisé (PDF, TXT ou MD uniquement).'
            : code === 'FILE_TOO_LARGE'
              ? 'Fichier trop volumineux (20 Mo maximum).'
              : 'Le téléversement a échoué.'
        );
      },
    });
  }

  reingest(doc: KnowledgeDocument): void {
    this.knowledgeService
      .reingest(this.selectedCourseId(), doc.id)
      .subscribe({ next: () => this.loadDocuments() });
  }

  statusClass(status: string): string {
    if (status === 'ready') return 'bg-emerald-100 text-emerald-800';
    if (status === 'failed') return 'bg-red-100 text-red-700';
    return 'bg-amber-100 text-amber-800';
  }
}
