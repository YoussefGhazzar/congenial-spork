/* Teacher dashboard: real courses, exams, sessions and learning oversight. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ExamsService } from '../../core/services/exams.service';
import { LearningService } from '../../core/services/learning.service';
import { ProctoringService } from '../../core/services/proctoring.service';
import { Exam } from '../../core/models/exam.model';
import { Course } from '../../core/models/learning.model';
import { ProctoringSession } from '../../core/models/proctoring.model';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 class="text-2xl font-bold mb-1">Tableau de bord enseignant</h1>
        <p class="text-slate-600 text-sm mb-4">
          Bienvenue {{ user()?.full_name }} — vos cours, vos examens et la surveillance des épreuves.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded">{{ error() }}</div>
      }

      <!-- Teaching summary -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-1 text-blue-700">{{ courses().length }} cours</h2>
          <p class="text-sm text-slate-600">Cours actifs de l'établissement.</p>
        </div>
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-1 text-blue-700">{{ exams().length }} examens</h2>
          <p class="text-sm text-slate-600">Examens planifiés, brouillons ou publiés.</p>
        </div>
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-1 text-blue-700">{{ pendingIncidents() }} incident(s)</h2>
          <p class="text-sm text-slate-600">Incidents de surveillance en attente d'examen humain.</p>
        </div>
      </div>

      <!-- Courses -->
      <section>
        <h2 class="text-lg font-semibold mb-3">Cours enseignés</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          @for (course of courses(); track course.id) {
            <div class="bg-white rounded shadow p-4">
              <h3 class="font-semibold text-blue-700">{{ course.code }}</h3>
              <p class="text-sm text-slate-800">{{ course.title }}</p>
              <p class="text-xs text-slate-500 mt-1">{{ course.documents }} document(s)</p>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">Aucun cours.</p>
          }
        </div>
      </section>

      <!-- Exams -->
      <section class="bg-white rounded shadow overflow-x-auto">
        <h2 class="text-lg font-semibold m-4">Examens à venir</h2>
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Titre</th>
              <th class="px-4 py-2">Date</th>
              <th class="px-4 py-2">Durée</th>
              <th class="px-4 py-2">Statut</th>
            </tr>
          </thead>
          <tbody>
            @for (exam of exams(); track exam.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2">{{ exam.title }}</td>
                <td class="px-4 py-2">{{ exam.starts_at | date:'short' }}</td>
                <td class="px-4 py-2">{{ exam.duration_min }} min</td>
                <td class="px-4 py-2 capitalize">{{ exam.status }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Aucun examen.</td></tr>
            }
          </tbody>
        </table>
      </section>

      <!-- Proctoring sessions -->
      <section class="bg-white rounded shadow p-4">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-lg font-semibold">Sessions de surveillance</h2>
          <a routerLink="/proctoring" class="text-sm text-blue-600 hover:underline">
            Ouvrir la console de surveillance →
          </a>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          @for (session of sessions(); track session.id) {
            <div class="border rounded p-3 text-sm">
              <p class="font-medium">{{ session.room_code }} — {{ session.source }}</p>
              <p class="text-slate-600 text-xs">
                Rétention jusqu'au {{ session.retention_until | date:'shortDate' }} —
                {{ session.pending_incidents }} incident(s) en attente
              </p>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">Aucune session ouverte.</p>
          }
        </div>
      </section>

      <!-- Learning oversight link -->
      <section class="bg-white rounded shadow p-4">
        <h2 class="text-lg font-semibold mb-2">Suivi des apprentissages</h2>
        <p class="text-sm text-slate-600 mb-3">
          Consultez la progression d'un étudiant (maîtrise par concept, faiblesses, recommandations)
          via l'API <code class="text-xs">/learning/progress?user_id=…</code> —
          la console étudiante reste accessible en vous connectant avec le compte de démonstration.
        </p>
        <a routerLink="/orchestrator" class="text-sm text-blue-600 hover:underline">
          Planifier une épreuve avec l'orchestrateur →
        </a>
      </section>
    </div>
  `,
})
export class TeacherDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private examsService = inject(ExamsService);
  private learningService = inject(LearningService);
  private proctoringService = inject(ProctoringService);

  user = this.authService.user;
  readonly courses = signal<Course[]>([]);
  readonly exams = signal<Exam[]>([]);
  readonly sessions = signal<ProctoringSession[]>([]);
  readonly pendingIncidents = signal(0);
  readonly error = signal('');

  ngOnInit(): void {
    this.learningService.listCourses().subscribe({
      next: (courses) => this.courses.set(courses),
      error: () => this.error.set('Impossible de charger les cours.'),
    });
    this.examsService.listExams().subscribe({
      next: (exams) => this.exams.set(exams),
    });
    this.proctoringService.listSessions().subscribe({
      next: (sessions) => this.sessions.set(sessions),
    });
    this.proctoringService.listIncidents({ status: 'pending' }).subscribe({
      next: (body) => this.pendingIncidents.set(body.total),
    });
  }
}
