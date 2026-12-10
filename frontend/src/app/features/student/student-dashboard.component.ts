/* Student dashboard: course picker, summary, mock exam, results, progress. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { LearningService } from '../../core/services/learning.service';
import {
  Course,
  CourseSummary,
  LearningProgress,
  MockAttempt,
  MockExam,
} from '../../core/models/learning.model';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 class="text-2xl font-bold mb-1">Espace étudiant</h1>
        <p class="text-slate-600 text-sm mb-4">
          Bienvenue {{ user()?.full_name }} — choisissez un cours pour réviser, générer une épreuve blanche et suivre votre progression.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="student-error">{{ error() }}</div>
      }

      <!-- Course picker -->
      <section data-testid="course-list">
        <h2 class="text-lg font-semibold mb-3">Mes cours</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          @for (course of courses(); track course.id) {
            <div class="bg-white rounded shadow p-4 hover:shadow-md transition">
              <h3 class="font-semibold text-blue-700">{{ course.code }}</h3>
              <p class="text-sm text-slate-800">{{ course.title }}</p>
              <p class="text-xs text-slate-500 mt-1">{{ course.documents }} document(s) de cours</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <button
                  (click)="summarize(course)"
                  [disabled]="loading()"
                  class="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded disabled:opacity-50"
                >
                  Résumé
                </button>
                <button
                  (click)="generateMock(course)"
                  [disabled]="loading()"
                  class="text-sm bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded disabled:opacity-50"
                >
                  Épreuve blanche
                </button>
              </div>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">Aucun cours disponible.</p>
          }
        </div>
      </section>

      <!-- Course summary -->
      @if (summary(); as s) {
        <section class="bg-white rounded shadow p-4" data-testid="course-summary">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-lg font-semibold">Résumé — {{ s.course_title }}</h2>
            <span class="text-xs px-2 py-1 rounded bg-slate-100 text-slate-600">
              {{ s.generation?.provider === 'deterministic' ? 'généré hors ligne' : 'généré par modèle' }}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 class="font-medium text-slate-700 mb-2">Concepts clés</h3>
              <ul class="list-disc list-inside text-sm text-slate-700 space-y-1">
                @for (concept of s.key_concepts; track concept) {
                  <li>{{ concept }}</li>
                }
              </ul>
            </div>
            <div>
              <h3 class="font-medium text-slate-700 mb-2">Questions / réponses</h3>
              @for (qa of s.qa; track qa.question) {
                <div class="mb-2 text-sm">
                  <p class="font-medium text-slate-800">{{ qa.question }}</p>
                  <p class="text-slate-600">{{ qa.answer }}</p>
                </div>
              }
              <h3 class="font-medium text-slate-700 mt-3 mb-2">Fiches</h3>
              @for (card of s.flashcards; track card.front) {
                <div class="border rounded p-2 mb-1 text-sm">
                  <span class="font-medium">{{ card.front }}</span> — {{ card.back }}
                </div>
              }
            </div>
          </div>

          <p class="text-xs text-slate-500 mt-3">
            Sources : {{ s.sources.join(', ') || 'aucune' }}
          </p>
        </section>
      }

      <!-- Mock exam -->
      @if (mockExam(); as m) {
        <section class="bg-white rounded shadow p-4" data-testid="mock-exam">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-lg font-semibold">{{ m.title }}</h2>
            <span class="text-xs text-slate-500">
              {{ m.blueprint.total }} questions — {{ m.blueprint.mcq }} QCM / {{ m.blueprint.open }} ouvertes
            </span>
          </div>

          <form (ngSubmit)="submitAnswers()" class="space-y-5">
            @for (q of m.questions; track q.id) {
              <div class="border border-slate-200 rounded p-3">
                <p class="font-medium text-sm text-slate-800 mb-2">
                  {{ q.id }}. {{ q.text }}
                  @if (q.type === 'open') { <span class="text-xs text-slate-400">(réponse ouverte)</span> }
                </p>
                @if (q.type === 'mcq' && q.options) {
                  <div class="space-y-1">
                    @for (option of q.options; track option; let i = $index) {
                      <label class="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          [name]="q.id"
                          [value]="i"
                          [checked]="answers()[q.id] === i"
                          (change)="setAnswer(q.id, i)"
                        />
                        {{ option }}
                      </label>
                    }
                  </div>
                } @else {
                  <textarea
                    class="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                    rows="2"
                    placeholder="Votre réponse…"
                    [value]="answers()[q.id] ?? ''"
                    (input)="setAnswer(q.id, $any($event.target).value)"
                  ></textarea>
                }
              </div>
            }
            <button
              type="submit"
              [disabled]="loading() || answeredCount() === 0"
              class="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
            >
              {{ loading() ? 'Correction…' : 'Soumettre mes réponses' }}
            </button>
          </form>
        </section>
      }

      <!-- Grading results -->
      @if (attempt(); as a) {
        <section class="bg-white rounded shadow p-4" data-testid="mock-result">
          <div class="flex items-center gap-3 mb-3">
            <h2 class="text-lg font-semibold">Résultats</h2>
            <span class="px-3 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold">
              {{ a.score }} / {{ a.max_score }}
            </span>
          </div>

          <div class="space-y-2">
            @for (f of a.feedback; track f.question_id) {
              <div
                class="border rounded p-3 text-sm"
                [ngClass]="f.correct
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-red-200 bg-red-50'"
              >
                <div class="flex items-center justify-between mb-1">
                  <span class="font-medium">{{ f.question_id }}. {{ f.text }}</span>
                  <span class="text-slate-600">{{ f.earned }}/{{ f.max }} pts</span>
                </div>
                <p class="text-slate-600">{{ f.justification }}</p>
              </div>
            }
          </div>

          @if (a.weaknesses.length) {
            <div class="mt-4 bg-amber-50 border border-amber-200 rounded p-3">
              <h3 class="font-medium text-amber-900 mb-1">Points à réviser</h3>
              <ul class="list-disc list-inside text-sm text-amber-900">
                @for (w of a.weaknesses; track w) {
                  <li>{{ w }}</li>
                }
              </ul>
            </div>
          }

          @if (a.recommendation) {
            <div class="mt-3 bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-900">
              <strong>Recommandation :</strong> {{ a.recommendation }}
            </div>
          }
        </section>
      }

      <!-- Progress -->
      @if (progress(); as p) {
        <section class="bg-white rounded shadow p-4" data-testid="progress">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-lg font-semibold">Ma progression</h2>
            <span class="px-3 py-1 rounded bg-blue-100 text-blue-800 font-semibold">
              maîtrise globale {{ p.overall_mastery }} %
            </span>
          </div>

          @if (p.concepts.length) {
            <div class="space-y-2 mb-3">
              @for (c of p.concepts; track c.concept) {
                <div class="flex items-center gap-3 text-sm">
                  <span class="w-40 text-slate-700">{{ c.concept }}</span>
                  <div class="flex-1 h-2 bg-slate-200 rounded overflow-hidden">
                    <div
                      class="h-full"
                      [ngClass]="c.score >= 60 ? 'bg-emerald-500' : 'bg-amber-500'"
                      [style.width.%]="c.score"
                    ></div>
                  </div>
                  <span class="w-12 text-right text-slate-600">{{ c.score }} %</span>
                </div>
              }
            </div>
          } @else {
            <p class="text-sm text-slate-500 mb-3">
              Passez une première épreuve blanche pour construire votre profil de progression.
            </p>
          }

          @if (p.weaknesses.length) {
            <p class="text-sm text-slate-700 mb-2">
              <strong>Faiblesses :</strong> {{ p.weaknesses.join(', ') }}
            </p>
          }
          <p class="text-sm text-blue-900 bg-blue-50 rounded p-2">
            {{ p.recommendation }}
          </p>
        </section>
      }
    </div>
  `,
})
export class StudentDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private learningService = inject(LearningService);

  user = this.authService.user;
  readonly courses = signal<Course[]>([]);
  readonly summary = signal<CourseSummary | null>(null);
  readonly mockExam = signal<MockExam | null>(null);
  readonly answers = signal<Record<string, unknown>>({});
  readonly attempt = signal<MockAttempt | null>(null);
  readonly progress = signal<LearningProgress | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.learningService.listCourses().subscribe({
      next: (courses) => this.courses.set(courses),
      error: () => this.error.set('Impossible de charger les cours.'),
    });
    this.learningService.progress().subscribe({
      next: (p) => this.progress.set(p),
    });
  }

  answeredCount(): number {
    return Object.keys(this.answers()).length;
  }

  summarize(course: Course): void {
    this.loading.set(true);
    this.error.set('');
    this.learningService.summarize(course.code).subscribe({
      next: (s) => {
        this.summary.set(s);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Le résumé a échoué.');
        this.loading.set(false);
      },
    });
  }

  generateMock(course: Course): void {
    this.loading.set(true);
    this.error.set('');
    this.attempt.set(null);
    this.answers.set({});
    this.learningService.generateMockExam(course.code, 10).subscribe({
      next: (m) => {
        this.mockExam.set(m);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("La génération de l'épreuve a échoué.");
        this.loading.set(false);
      },
    });
  }

  setAnswer(questionId: string, value: unknown): void {
    this.answers.update((a) => ({ ...a, [questionId]: value }));
  }

  submitAnswers(): void {
    const mock = this.mockExam();
    if (!mock) return;
    this.loading.set(true);
    this.learningService.grade(mock.id, this.answers()).subscribe({
      next: (a) => {
        this.attempt.set(a);
        this.mockExam.set(null);
        this.loading.set(false);
        // Refresh progress with the new attempt.
        this.learningService.progress().subscribe((p) => this.progress.set(p));
      },
      error: () => {
        this.error.set('La correction a échoué.');
        this.loading.set(false);
      },
    });
  }
}
