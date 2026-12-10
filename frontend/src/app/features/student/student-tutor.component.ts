/* Student: Socratic AI tutor — conversations, exercises, spaced review plan. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LearningService } from '../../core/services/learning.service';
import { TutorService } from '../../core/services/tutor.service';
import { Course } from '../../core/models/learning.model';
import {
  ExerciseResponse,
  ReviewPlan,
  TutorConversationView,
  TutorMessage,
} from '../../core/models/tutor.model';

@Component({
  selector: 'app-student-tutor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Tuteur pédagogique</h1>
        <p class="text-slate-600 text-sm">
          Le tuteur suit la méthode socratique : il questionne, guide par indices, confronte les idées
          reçues — et s'appuie sur les supports de cours indexés et tes résultats réels d'épreuves blanches.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="tutor-error">{{ error() }}</div>
      }

      <!-- Course + start -->
      <div class="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end" data-testid="tutor-setup">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Cours</label>
          <select [value]="selectedCourseId()" (change)="onCourseChange($any($event.target).value)" class="border rounded px-3 py-2 text-sm">
            @for (course of courses(); track course.id) {
              <option [value]="course.id">{{ course.code }} — {{ course.title }}</option>
            }
          </select>
        </div>
        <button
          (click)="start()"
          [disabled]="!selectedCourseId() || loading()"
          class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
        >
          Démarrer une séance
        </button>
        <button
          (click)="loadReviewPlan()"
          [disabled]="!selectedCourseId()"
          class="bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium py-2 px-4 rounded"
        >
          Plan de révision (FSRS)
        </button>
        <button
          (click)="generateExercise()"
          [disabled]="!selectedCourseId() || loading()"
          class="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
        >
          Exercice personnalisé
        </button>
      </div>

      <!-- Conversation -->
      @if (conversation(); as c) {
        <section class="bg-white rounded shadow p-4" data-testid="tutor-conversation">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 class="text-lg font-semibold">{{ c.title }}</h2>
            <span class="px-2 py-1 rounded bg-blue-100 text-blue-800 text-xs font-semibold" data-testid="socratic-state">
              état socratique : {{ c.socratic_state }}
            </span>
          </div>

          <div class="space-y-3 max-h-[420px] overflow-y-auto mb-4" data-testid="tutor-messages">
            @for (message of c.messages; track message.id) {
              <div
                class="rounded p-3 text-sm"
                [ngClass]="message.role === 'student' ? 'bg-blue-50 ml-12' : 'bg-slate-50 mr-12'"
              >
                <div class="text-xs font-semibold mb-1" [ngClass]="message.role === 'student' ? 'text-blue-700' : 'text-slate-600'">
                  {{ message.role === 'student' ? 'Moi' : 'Tuteur' }}
                </div>
                <p class="whitespace-pre-line text-slate-800">{{ message.content }}</p>
                @if (message.citations.length) {
                  <div class="mt-2 border-l-2 border-emerald-400 pl-2 text-xs text-slate-600">
                    Sources :
                    @for (citation of message.citations; track citation.snippet) {
                      <div>{{ citation.document_title }}@if (citation.page) { — p. {{ citation.page }} }</div>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <form (ngSubmit)="send()" class="flex gap-2">
            <input
              type="text"
              [value]="draft()"
              (input)="draft.set($any($event.target).value)"
              placeholder="Votre réponse…"
              class="flex-1 border border-slate-300 rounded px-3 py-2 text-sm"
            />
            <button
              type="submit"
              [disabled]="!draft().trim() || sending()"
              class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded disabled:opacity-50"
            >
              {{ sending() ? '…' : 'Envoyer' }}
            </button>
          </form>
        </section>
      }

      <!-- Review plan -->
      @if (reviewPlan(); as plan) {
        <section class="bg-white rounded shadow p-4" data-testid="review-plan">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 class="text-lg font-semibold">Plan de révision espacée</h2>
            <span class="px-2 py-1 rounded text-xs font-semibold" [ngClass]="urgencyClass(plan.urgency.urgency)">
              urgence : {{ plan.urgency.urgency }}
            </span>
          </div>
          <p class="text-sm text-blue-900 bg-blue-50 rounded p-2 mb-3">{{ plan.urgency.recommendation }}</p>
          <div class="space-y-1">
            @for (concept of plan.concepts; track concept.concept) {
              <div class="flex items-center gap-3 text-sm">
                <span class="w-40 text-slate-700">{{ concept.concept }}</span>
                <span class="text-xs text-slate-500">FSRS {{ concept.fsrs_rating }}/4</span>
                <span class="text-xs text-slate-500">stabilité {{ concept.stability_days }} j</span>
                <span class="text-xs text-slate-500">à revoir le {{ concept.due | date:'shortDate' }}</span>
              </div>
            } @empty {
              <p class="text-sm text-slate-400">Passe une épreuve blanche pour construire ton plan de révision.</p>
            }
          </div>
        </section>
      }

      <!-- Exercise -->
      @if (exercise(); as ex) {
        <section class="bg-white rounded shadow p-4" data-testid="exercise">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-lg font-semibold">Exercice personnalisé</h2>
            <span class="text-xs px-2 py-1 rounded bg-amber-100 text-amber-800">cible : {{ ex.target_concept }}</span>
          </div>
          <p class="text-sm text-slate-800">{{ ex.exercise }}</p>
          @if (ex.citation) {
            <p class="text-xs text-slate-500 mt-2">
              Source : {{ ex.citation.document_title }}@if (ex.citation.page) { — p. {{ ex.citation.page }} }
            </p>
          }
        </section>
      }
    </div>
  `,
})
export class StudentTutorComponent implements OnInit {
  private learningService = inject(LearningService);
  private tutorService = inject(TutorService);

  readonly courses = signal<Course[]>([]);
  readonly selectedCourseId = signal('');
  readonly conversation = signal<TutorConversationView | null>(null);
  readonly reviewPlan = signal<ReviewPlan | null>(null);
  readonly exercise = signal<ExerciseResponse | null>(null);
  readonly draft = signal('');
  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.learningService.listCourses().subscribe((courses) => {
      this.courses.set(courses);
      if (courses.length) this.selectedCourseId.set(courses[0].id);
    });
  }

  onCourseChange(courseId: string): void {
    this.selectedCourseId.set(courseId);
    this.conversation.set(null);
    this.reviewPlan.set(null);
    this.exercise.set(null);
  }

  start(): void {
    const courseId = this.selectedCourseId();
    if (!courseId) return;
    this.loading.set(true);
    this.error.set('');
    this.tutorService.startConversation(courseId).subscribe({
      next: (c) => {
        this.conversation.set(c);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Impossible de démarrer la séance.');
      },
    });
  }

  send(): void {
    const conversation = this.conversation();
    const text = this.draft().trim();
    if (!conversation || !text) return;
    this.sending.set(true);
    this.tutorService.sendMessage(conversation.id, text).subscribe({
      next: (turn) => {
        this.appendStudentMessage(text, turn);
        this.draft.set('');
        this.sending.set(false);
      },
      error: () => {
        this.sending.set(false);
        this.error.set("L'envoi a échoué.");
      },
    });
  }

  private appendStudentMessage(text: string, turn: { socratic_state: string; reply: string; citations: any[] }): void {
    const conversation = this.conversation();
    if (!conversation) return;
    const studentMsg: Partial<TutorMessage> = {
      id: `local-${Date.now()}-s`,
      role: 'student',
      content: text,
      citations: [],
      state_after: turn.socratic_state,
      created_at: new Date().toISOString(),
    };
    const tutorMsg: Partial<TutorMessage> = {
      id: `local-${Date.now()}-t`,
      role: 'tutor',
      content: turn.reply,
      citations: turn.citations,
      state_after: turn.socratic_state,
      created_at: new Date().toISOString(),
    };
    this.conversation.set({
      ...conversation,
      socratic_state: turn.socratic_state as typeof conversation.socratic_state,
      messages: [...conversation.messages, studentMsg as TutorMessage, tutorMsg as TutorMessage],
    });
  }

  loadReviewPlan(): void {
    const courseId = this.selectedCourseId();
    if (!courseId) return;
    this.tutorService.reviewPlan(courseId).subscribe({
      next: (plan) => this.reviewPlan.set(plan),
    });
  }

  generateExercise(): void {
    const courseId = this.selectedCourseId();
    if (!courseId) return;
    this.loading.set(true);
    this.tutorService.exercise(courseId).subscribe({
      next: (ex) => {
        this.exercise.set(ex);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set("La génération de l'exercice a échoué.");
      },
    });
  }

  urgencyClass(urgency: string): string {
    if (urgency === 'critical') return 'bg-red-100 text-red-700';
    if (urgency === 'high') return 'bg-amber-100 text-amber-800';
    if (urgency === 'normal') return 'bg-blue-100 text-blue-800';
    return 'bg-slate-100 text-slate-600';
  }
}
