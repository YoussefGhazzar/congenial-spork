/* Orchestrator page: submit a task, inspect the plan, approve it, follow the trace. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AgentsService } from '../../core/services/agents.service';
import { AgentPlan } from '../../core/models/agent-plan.model';

@Component({
  selector: 'app-orchestrator',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Orchestrateur</h1>
        <p class="text-slate-600 text-sm mb-4">
          Décrivez une intention métier : l'orchestrateur construit un plan d'étapes visible,
          puis l'exécution est soumise à validation humaine.
        </p>
      </div>

      <form [formGroup]="requestForm" (ngSubmit)="generatePlan()" class="bg-white rounded shadow p-4 space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Intention (langage naturel)</label>
          <textarea
            formControlName="text"
            rows="2"
            class="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Organise l'examen de manipulation de données du 14 mars pour 120 étudiants."
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Date</label>
            <input type="date" formControlName="date" class="w-full border border-slate-300 rounded px-3 py-2" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Heure</label>
            <input type="time" formControlName="start_time" class="w-full border border-slate-300 rounded px-3 py-2" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Durée (min)</label>
            <input type="number" formControlName="duration_min" class="w-full border border-slate-300 rounded px-3 py-2" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Étudiants</label>
            <input type="number" formControlName="student_count" class="w-full border border-slate-300 rounded px-3 py-2" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Cours</label>
            <input type="text" formControlName="course_id" class="w-full border border-slate-300 rounded px-3 py-2" />
          </div>
        </div>

        <div class="flex items-center justify-between">
          <label class="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" formControlName="camera_required" class="h-4 w-4" />
            Caméra obligatoire
          </label>
          <button
            type="submit"
            [disabled]="requestForm.invalid || loading()"
            class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
          >
            {{ loading() ? 'Construction du plan...' : 'Construire le plan' }}
          </button>
        </div>
      </form>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="orchestrator-error">{{ error() }}</div>
      }

      @if (plan(); as p) {
        <div class="bg-white rounded shadow p-4" data-testid="plan">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 class="text-lg font-semibold">Plan {{ p.intent }}</h2>
            <div class="flex items-center gap-2">
              <span class="text-xs text-slate-500">Mode modèle : {{ p.llm_mode }}</span>
              <span
                class="px-2 py-1 rounded text-xs font-semibold"
                [ngClass]="statusClass(p.status)"
                data-testid="plan-status"
              >{{ p.status }}</span>
            </div>
          </div>
          <p class="text-sm text-slate-600 mb-3">{{ p.request_text }}</p>

          @if (p.attention_points.length > 0) {
            <div class="bg-amber-50 border border-amber-200 rounded p-3 mb-4">
              <h3 class="font-medium text-amber-900 mb-1">Points d'attention</h3>
              <ul class="list-disc list-inside text-sm text-amber-900">
                @for (point of p.attention_points; track point) {
                  <li>{{ point }}</li>
                }
              </ul>
            </div>
          }

          <div class="space-y-2" data-testid="plan-steps">
            @for (step of p.steps; track step.id) {
              <div class="border border-slate-200 rounded p-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-xs flex items-center justify-center">{{ step.id }}</span>
                    <span class="font-medium text-sm">{{ step.agent }}</span>
                    <span class="text-slate-500 text-sm">{{ step.action }}</span>
                  </div>
                  <div class="flex items-center gap-2 text-xs">
                    @if (step.requires_approval) {
                      <span class="px-2 py-0.5 rounded bg-purple-100 text-purple-800">validation requise</span>
                    }
                    @if (step.duration_ms !== null && step.duration_ms !== undefined) {
                      <span class="text-slate-500">{{ step.duration_ms }} ms</span>
                    }
                    <span class="px-2 py-0.5 rounded font-semibold" [ngClass]="statusClass(step.status)">{{ step.status }}</span>
                  </div>
                </div>
                <p class="text-sm text-slate-600 mt-1">{{ step.description }}</p>
                @if (step.error) {
                  <p class="text-sm text-red-700 mt-1">
                    <span class="font-semibold">{{ step.error.code }}</span> — {{ step.error.message }}
                  </p>
                }
                @if (step.output) {
                  <details class="mt-2">
                    <summary class="text-xs text-blue-700 cursor-pointer">Sortie de l'agent</summary>
                    <pre class="mt-1 bg-slate-50 rounded p-2 text-xs overflow-auto max-h-48">{{ format(step.output) }}</pre>
                  </details>
                }
              </div>
            }
          </div>

          @if (p.status === 'awaiting_approval') {
            <div class="mt-4 border-t border-slate-200 pt-4">
              <label class="block text-sm font-medium text-slate-700 mb-1">Commentaire de validation</label>
              <input
                type="text"
                [value]="comment()"
                (input)="comment.set($any($event.target).value)"
                class="w-full border border-slate-300 rounded px-3 py-2 mb-3"
                placeholder="Décision administrative et remarques"
              />
              <div class="flex gap-2">
                <button
                  (click)="approve('approve')"
                  [disabled]="busy()"
                  class="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
                  data-testid="approve-button"
                >Approuver le plan</button>
                <button
                  (click)="approve('reject')"
                  [disabled]="busy()"
                  class="bg-slate-600 hover:bg-slate-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
                  data-testid="reject-button"
                >Refuser</button>
              </div>
            </div>
          }

          @if (p.status === 'approved') {
            <div class="mt-4 border-t border-slate-200 pt-4">
              <button
                (click)="execute()"
                [disabled]="busy()"
                class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
                data-testid="execute-button"
              >Exécuter le plan</button>
              <p class="text-sm text-slate-600 mt-2">
                Les étapes d'écriture réservent les salles, appliquent le plan de salle et ouvrent les sessions de surveillance.
              </p>
            </div>
          }
        </div>

        <div class="bg-white rounded shadow p-4" data-testid="plan-trace">
          <h2 class="text-lg font-semibold mb-3">Trace d'exécution</h2>
          <ol class="space-y-1 text-sm">
            @for (event of p.trace; track $index) {
              <li class="flex gap-2">
                <span class="text-slate-400 font-mono text-xs">{{ event.at | date: 'HH:mm:ss' }}</span>
                <span class="font-medium">{{ event.event }}</span>
                @if (event.step_id) {
                  <span class="text-slate-500">étape {{ event.step_id }} · {{ event.agent }}</span>
                }
              </li>
            }
          </ol>
        </div>
      }
    </div>
  `,
})
export class OrchestratorComponent implements OnInit {
  private fb = inject(FormBuilder);
  private agentsService = inject(AgentsService);

  plan = signal<AgentPlan | null>(null);
  loading = signal(false);
  busy = signal(false);
  error = signal<string | null>(null);
  comment = signal('');

  requestForm = this.fb.nonNullable.group({
    text: ['Organise l\'examen de manipulation de données du 14 mars pour 120 étudiants.'],
    date: ['2027-03-14'],
    start_time: ['08:00'],
    duration_min: [120],
    student_count: [120],
    course_id: ['DB201'],
    camera_required: [true],
  });

  ngOnInit(): void {
    // Nothing to load: the plan is created on demand.
  }

  generatePlan(): void {
    if (this.requestForm.invalid) return;
    const raw = this.requestForm.getRawValue();

    this.loading.set(true);
    this.error.set(null);

    this.agentsService
      .createPlan({
        text: raw.text,
        payload: {
          date: raw.date,
          start_time: raw.start_time,
          duration_min: raw.duration_min,
          student_count: raw.student_count,
          course_id: raw.course_id,
          camera_required: raw.camera_required,
          min_capacity: 30,
        },
      })
      .subscribe({
        next: (plan) => {
          this.plan.set(plan);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(
            err.error?.error?.message ?? 'Impossible de construire le plan.'
          );
        },
      });
  }

  approve(decision: 'approve' | 'reject'): void {
    const current = this.plan();
    if (!current) return;

    this.busy.set(true);
    this.error.set(null);
    this.agentsService
      .approve(current.plan_id, { decision, comment: this.comment() })
      .subscribe({
        next: (plan) => {
          this.plan.set(plan);
          this.busy.set(false);
        },
        error: (err) => {
          this.busy.set(false);
          this.error.set(err.error?.error?.message ?? 'Décision impossible à enregistrer.');
        },
      });
  }

  execute(): void {
    const current = this.plan();
    if (!current) return;

    this.busy.set(true);
    this.error.set(null);
    this.agentsService.execute(current.plan_id).subscribe({
      next: (plan) => {
        this.plan.set(plan);
        this.busy.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(err.error?.error?.message ?? 'Exécution impossible.');
      },
    });
  }

  format(output: Record<string, unknown>): string {
    return JSON.stringify(output, null, 2);
  }

  statusClass(status: string): string {
    switch (status) {
      case 'succeeded':
      case 'completed':
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'failed':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'running':
      case 'executing':
        return 'bg-blue-100 text-blue-800';
      case 'skipped':
      case 'cancelled':
        return 'bg-amber-100 text-amber-800';
      case 'awaiting_approval':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }
}
