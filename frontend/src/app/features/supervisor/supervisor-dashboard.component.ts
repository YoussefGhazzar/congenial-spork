/* Supervisor dashboard: institution overview, course analytics, comparisons,
students who may need support — every indicator explained, advisory only. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LearningService } from '../../core/services/learning.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { Course } from '../../core/models/learning.model';
import {
  CourseAnalytics,
  CourseComparisonRow,
  InstitutionOverview,
  SupportStudent,
} from '../../core/models/analytics.model';

@Component({
  selector: 'app-supervisor-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 class="text-2xl font-bold mb-1">Supervision pédagogique</h1>
        <p class="text-slate-600 text-sm">
          Indicateurs agrégés au niveau établissement et cours. Chaque signal est consultatif,
          expliqué et appuyé par des données réelles — aucune décision disciplinaire ici.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded">{{ error() }}</div>
      }

      <!-- Overview -->
      @if (overview(); as o) {
        <section class="grid grid-cols-1 md:grid-cols-4 gap-4" data-testid="overview">
          <div class="bg-white rounded shadow p-4">
            <h2 class="text-2xl font-bold text-blue-700">{{ o.students }}</h2>
            <p class="text-xs text-slate-500">étudiants</p>
          </div>
          <div class="bg-white rounded shadow p-4">
            <h2 class="text-2xl font-bold text-blue-700">{{ o.courses }}</h2>
            <p class="text-xs text-slate-500">cours actifs</p>
          </div>
          <div class="bg-white rounded shadow p-4">
            <h2 class="text-2xl font-bold text-blue-700">{{ o.mock_attempts }}</h2>
            <p class="text-xs text-slate-500">tentatives d'épreuves blanches</p>
          </div>
          <div class="bg-white rounded shadow p-4">
            <h2 class="text-2xl font-bold text-blue-700">
              {{ o.average_score !== null ? o.average_score + ' %' : '—' }}
            </h2>
            <p class="text-xs text-slate-500">score moyen</p>
          </div>
        </section>
      }

      <!-- Course selector + course analytics -->
      <section class="space-y-4" data-testid="course-analytics">
        <div class="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-center">
          <h2 class="text-lg font-semibold">Cours analysé</h2>
          <select [value]="selectedCourseId()" (change)="onCourseChange($any($event.target).value)" class="border rounded px-3 py-2 text-sm">
            @for (course of courses(); track course.id) {
              <option [value]="course.id">{{ course.code }} — {{ course.title }}</option>
            }
          </select>
        </div>

        @if (analytics(); as a) {
          <div class="bg-white rounded shadow p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 class="font-semibold">{{ a.course_code }} — {{ a.course_title }}</h3>
              <span class="text-xs text-slate-500">
                {{ a.attempts }} tentative(s) · {{ a.students_with_attempt }} étudiant(s) actif(s)
                · moyenne {{ a.average_score !== null ? a.average_score + ' %' : '—' }}
              </span>
            </div>

            @if (a.indicators.length) {
              <div class="space-y-2 mb-4">
                <h4 class="text-sm font-medium text-slate-700">Signaux pédagogiques</h4>
                @for (indicator of a.indicators; track indicator.indicator) {
                  <div class="border rounded p-3 text-sm" [ngClass]="indicatorClass(indicator.level)">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="px-2 py-0.5 rounded text-xs font-semibold">{{ indicator.level }}</span>
                      <span class="text-xs text-slate-500">{{ indicator.indicator }}</span>
                    </div>
                    <p class="text-slate-700">{{ indicator.explanation }}</p>
                  </div>
                }
              </div>
            } @else {
              <p class="text-sm text-slate-500 mb-4">Aucun signal sur ce cours.</p>
            }

            <div class="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-900">
              <strong>Accompagnement suggéré :</strong> {{ a.support_suggestion }}
            </div>
          </div>
        }

        <!-- Students needing support -->
        @if (support(); as s) {
          <div class="bg-white rounded shadow p-4" data-testid="support-list">
            <h3 class="font-semibold mb-2">Étudiants à soutenir (consultatif)</h3>
            @if (s.length) {
              <div class="space-y-2">
                @for (student of s; track student.user_id) {
                  <div class="border rounded p-3 text-sm flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p class="text-slate-700">{{ student.reason }}</p>
                      <p class="text-xs text-slate-500">tendance : {{ student.trend }}</p>
                    </div>
                    <span class="px-2 py-1 rounded text-xs font-semibold bg-amber-100 text-amber-800">
                      {{ student.average_mastery }} %
                    </span>
                  </div>
                }
              </div>
            } @else {
              <p class="text-sm text-slate-500">
                Aucun étudiant sous le seuil de maîtrise (ou cohorte trop petite pour l'analyse).
              </p>
            }
          </div>
        }
      </section>

      <!-- Course comparison -->
      @if (comparison(); as rows) {
        <section class="bg-white rounded shadow overflow-x-auto" data-testid="comparison">
          <h2 class="text-lg font-semibold m-4">Comparaison des cours</h2>
          <table class="min-w-full">
            <thead>
              <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
                <th class="px-4 py-2">Cours</th>
                <th class="px-4 py-2">Moyenne</th>
                <th class="px-4 py-2">Tentatives</th>
                <th class="px-4 py-2">Étudiants actifs</th>
                <th class="px-4 py-2">Notions faibles</th>
                <th class="px-4 py-2">Signaux</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows; track row.course_id) {
                <tr class="border-t text-sm">
                  <td class="px-4 py-2 font-medium">{{ row.course_code }}</td>
                  <td class="px-4 py-2">{{ row.average_score !== null ? row.average_score + ' %' : '—' }}</td>
                  <td class="px-4 py-2">{{ row.attempts }}</td>
                  <td class="px-4 py-2">{{ row.students_with_attempt }}</td>
                  <td class="px-4 py-2">{{ row.weak_concepts }}</td>
                  <td class="px-4 py-2 text-xs text-slate-500">{{ row.indicators.join(', ') || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      }
    </div>
  `,
})
export class SupervisorDashboardComponent implements OnInit {
  private learningService = inject(LearningService);
  private analyticsService = inject(AnalyticsService);

  readonly overview = signal<InstitutionOverview | null>(null);
  readonly courses = signal<Course[]>([]);
  readonly selectedCourseId = signal('');
  readonly analytics = signal<CourseAnalytics | null>(null);
  readonly support = signal<SupportStudent[] | null>(null);
  readonly comparison = signal<CourseComparisonRow[] | null>(null);
  readonly error = signal('');

  ngOnInit(): void {
    this.analyticsService.overview().subscribe({
      next: (o) => this.overview.set(o),
      error: () => this.error.set('Impossible de charger la vue établissement.'),
    });
    this.analyticsService.courseComparison().subscribe({
      next: (body) => this.comparison.set(body.courses),
    });
    this.learningService.listCourses().subscribe((courses) => {
      this.courses.set(courses);
      if (courses.length) {
        this.selectedCourseId.set(courses[0].id);
        this.loadCourse();
      }
    });
  }

  onCourseChange(courseId: string): void {
    this.selectedCourseId.set(courseId);
    this.loadCourse();
  }

  loadCourse(): void {
    const courseId = this.selectedCourseId();
    if (!courseId) return;
    this.analyticsService.course(courseId).subscribe({
      next: (a) => this.analytics.set(a),
    });
    this.analyticsService.studentsNeedingSupport(courseId).subscribe({
      next: (body) => this.support.set(body.students),
    });
  }

  indicatorClass(level: string): string {
    if (level === 'high') return 'border-red-200 bg-red-50';
    if (level === 'medium') return 'border-amber-200 bg-amber-50';
    return 'border-slate-200 bg-slate-50';
  }
}
