/* Admin exam management page with allocation and CSV export. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ExamsService } from '../../core/services/exams.service';
import { Exam, SeatingPlan } from '../../core/models/exam.model';

@Component({
  selector: 'app-admin-exams',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 class="text-2xl font-bold mb-4">Examens et affectations</h1>

        <form [formGroup]="createForm" (ngSubmit)="createExam()" class="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded shadow">
          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-slate-700 mb-1">Titre</label>
            <input type="text" formControlName="title" class="w-full border rounded px-3 py-2" placeholder="Examen de rattrapage" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Date et heure</label>
            <input type="datetime-local" formControlName="starts_at" class="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Durée (min)</label>
            <input type="number" formControlName="duration_min" class="w-full border rounded px-3 py-2" />
          </div>
          <div class="md:col-span-4 flex justify-end">
            <button type="submit" [disabled]="createForm.invalid || creating()" class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50">
              {{ creating() ? 'Création…' : 'Créer un examen' }}
            </button>
          </div>
        </form>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded">{{ error() }}</div>
      }

      <div class="bg-white rounded shadow overflow-hidden">
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Titre</th>
              <th class="px-4 py-2">Date</th>
              <th class="px-4 py-2">Durée</th>
              <th class="px-4 py-2">Statut</th>
              <th class="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (exam of exams(); track exam.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2">{{ exam.title }}</td>
                <td class="px-4 py-2">{{ exam.starts_at | date:'short' }}</td>
                <td class="px-4 py-2">{{ exam.duration_min }} min</td>
                <td class="px-4 py-2 capitalize">{{ exam.status }}</td>
                <td class="px-4 py-2 space-x-2">
                  <button (click)="allocate(exam.id)" class="text-blue-600 hover:underline">Affecter</button>
                  <button (click)="loadSeatingPlan(exam.id)" class="text-blue-600 hover:underline">Plan</button>
                  <button (click)="downloadCsv(exam)" class="text-blue-600 hover:underline">CSV</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (activeSeatingPlan()) {
        <div class="bg-white rounded shadow p-4">
          <h2 class="text-lg font-semibold mb-2">Plan de salle — {{ activeSeatingPlan()?.exam_title }}</h2>
          <p class="text-sm text-slate-600 mb-4">Total : {{ activeSeatingPlan()?.total_students }} étudiants</p>
          @for (room of activeSeatingPlan()?.rooms; track room.room_id) {
            <div class="mb-4">
              <h3 class="font-medium text-slate-800">{{ room.room_code }} (capacité {{ room.capacity }})</h3>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                @for (seat of room.seats; track seat.seat_label) {
                  <div class="border rounded p-2 text-sm">
                    <div class="font-semibold">{{ seat.seat_label }}</div>
                    <div class="text-slate-600 truncate">{{ seat.full_name }}</div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class AdminExamsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private examsService = inject(ExamsService);

  exams = signal<Exam[]>([]);
  activeSeatingPlan = signal<SeatingPlan | null>(null);
  creating = signal(false);
  error = signal<string | null>(null);

  createForm = this.fb.nonNullable.group({
    title: [''],
    starts_at: [''],
    duration_min: [60],
  });

  ngOnInit(): void {
    this.loadExams();
  }

  loadExams(): void {
    this.error.set(null);
    this.examsService.listExams().subscribe({
      next: (exams) => this.exams.set(exams),
      error: () => this.error.set('Impossible de charger les examens.'),
    });
  }

  createExam(): void {
    if (this.createForm.invalid) return;
    const raw = this.createForm.getRawValue();
    if (!raw.title || !raw.starts_at) return;

    this.creating.set(true);
    this.error.set(null);
    this.examsService
      .createExam({
        title: raw.title,
        starts_at: new Date(raw.starts_at).toISOString(),
        duration_min: raw.duration_min,
        status: 'draft',
      })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.createForm.reset({ duration_min: 60 });
          this.loadExams();
        },
        error: () => {
          this.creating.set(false);
          this.error.set('Impossible de créer l\'examen.');
        },
      });
  }

  allocate(examId: string): void {
    this.error.set(null);
    this.examsService.allocate(examId).subscribe({
      next: () => this.loadSeatingPlan(examId),
      error: (err) => {
        const message = err.error?.error?.message ?? 'Impossible d\'affecter les salles.';
        this.error.set(message);
      },
    });
  }

  loadSeatingPlan(examId: string): void {
    this.error.set(null);
    this.examsService.getSeatingPlan(examId).subscribe({
      next: (plan) => this.activeSeatingPlan.set(plan),
      error: () => this.error.set('Impossible de charger le plan de salle.'),
    });
  }

  downloadCsv(exam: Exam): void {
    this.examsService.downloadAttendanceCsv(exam.id, exam.title);
  }
}
