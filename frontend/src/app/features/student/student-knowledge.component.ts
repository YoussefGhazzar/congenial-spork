/* Student: academic search + grounded Q&A with citations over the course knowledge base. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LearningService } from '../../core/services/learning.service';
import { KnowledgeService } from '../../core/services/knowledge.service';
import { Course } from '../../core/models/learning.model';
import { AskResponse, SearchResponse } from '../../core/models/knowledge.model';

@Component({
  selector: 'app-student-knowledge',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Base de connaissances du cours</h1>
        <p class="text-slate-600 text-sm">
          Recherche hybride (vectorielle + plein texte) dans les supports indexés du cours.
          Les réponses citent leurs sources — sans source, la plateforme refuse de répondre.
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
      </div>

      <!-- Search + ask -->
      <div class="bg-white rounded shadow p-4 space-y-4" data-testid="search-form">
        <div class="flex flex-wrap gap-2">
          <input
            type="text"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            placeholder="Rechercher dans les supports du cours…"
            class="flex-1 border border-slate-300 rounded px-3 py-2 text-sm"
          />
          <button
            (click)="search()"
            [disabled]="query().length < 2 || searching()"
            class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
          >
            {{ searching() ? 'Recherche…' : 'Rechercher' }}
          </button>
          <button
            (click)="ask()"
            [disabled]="query().length < 2 || asking()"
            class="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
          >
            {{ asking() ? 'Rédaction…' : 'Demander (avec sources)' }}
          </button>
        </div>
      </div>

      <!-- Search results -->
      @if (results(); as r) {
        <section class="bg-white rounded shadow p-4" data-testid="search-results">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-lg font-semibold">Passages retrouvés</h2>
            <span class="text-xs text-slate-500">
              {{ r.total }} résultat(s) — mode {{ r.mode }} : vectoriel + plein texte (fusion RRF)
            </span>
          </div>
          <div class="space-y-2">
            @for (item of r.items; track item.chunk_id) {
              <div class="border border-slate-200 rounded p-3">
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                  <span class="px-2 py-0.5 rounded bg-slate-100 font-medium">{{ item.channel === 'vector' ? 'vecteur' : 'texte' }}</span>
                  <span>{{ item.document_title }}</span>
                  @if (item.page) { <span>p. {{ item.page }}</span> }
                  <span>score {{ item.score | number:'1.0-3' }}</span>
                </div>
                <p class="text-sm text-slate-700">{{ item.content }}</p>
              </div>
            } @empty {
              <p class="text-sm text-slate-400">Aucun passage trouvé.</p>
            }
          </div>
        </section>
      }

      <!-- Grounded answer -->
      @if (answer(); as a) {
        <section class="bg-white rounded shadow p-4" data-testid="grounded-answer">
          <h2 class="text-lg font-semibold mb-2">Réponse ancrée dans les sources</h2>
          <p class="text-sm text-slate-700 whitespace-pre-line mb-4">{{ a.answer }}</p>

          <h3 class="font-medium text-slate-700 mb-2">Sources citées</h3>
          <div class="space-y-2">
            @for (citation of a.citations; track citation.chunk_id) {
              <div class="border-l-4 border-emerald-400 bg-emerald-50 rounded p-2 text-sm">
                <p class="font-medium text-emerald-900">
                  {{ citation.document_title }}@if (citation.page) { — page {{ citation.page }} }
                </p>
                <p class="text-slate-600">{{ citation.snippet }}</p>
              </div>
            }
          </div>
          <p class="text-xs text-slate-500 mt-3">
            Garantie : {{ a.grounding.retrieved_chunks }} passage(s) mobilisé(s) ;
            réponse extraite des sources (jamais inventée sans ancrage).
          </p>
        </section>
      }

      @if (refused()) {
        <div class="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded text-sm" data-testid="refusal">
          Aucun passage indexé ne correspond : la plateforme refuse de répondre sans source.
        </div>
      }
    </div>
  `,
})
export class StudentKnowledgeComponent implements OnInit {
  private learningService = inject(LearningService);
  private knowledgeService = inject(KnowledgeService);

  readonly courses = signal<Course[]>([]);
  readonly selectedCourseId = signal('');
  readonly query = signal('');
  readonly results = signal<SearchResponse | null>(null);
  readonly answer = signal<AskResponse | null>(null);
  readonly refused = signal(false);
  readonly searching = signal(false);
  readonly asking = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.learningService.listCourses().subscribe((courses) => {
      this.courses.set(courses);
      if (courses.length) this.selectedCourseId.set(courses[0].id);
    });
  }

  onCourseChange(courseId: string): void {
    this.selectedCourseId.set(courseId);
    this.results.set(null);
    this.answer.set(null);
    this.refused.set(false);
  }

  search(): void {
    const courseId = this.selectedCourseId();
    if (!courseId || this.query().length < 2) return;
    this.searching.set(true);
    this.refused.set(false);
    this.knowledgeService.search(courseId, this.query()).subscribe({
      next: (r) => {
        this.results.set(r);
        this.searching.set(false);
      },
      error: () => {
        this.searching.set(false);
        this.error.set('La recherche a échoué.');
      },
    });
  }

  ask(): void {
    const courseId = this.selectedCourseId();
    if (!courseId || this.query().length < 2) return;
    this.asking.set(true);
    this.refused.set(false);
    this.knowledgeService.ask(courseId, this.query()).subscribe({
      next: (a) => {
        this.answer.set(a);
        this.asking.set(false);
        this.results.set(null);
      },
      error: (err) => {
        this.asking.set(false);
        if (err?.error?.error?.code === 'NO_GROUNDED_SOURCES') {
          this.refused.set(true);
          this.answer.set(null);
        } else {
          this.error.set('La question a échoué.');
        }
      },
    });
  }
}
