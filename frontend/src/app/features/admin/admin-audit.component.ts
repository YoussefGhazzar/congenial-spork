/* Admin audit log viewer: append-only trail of every business action. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DatePipe } from '@angular/common';
import { AuditService, AuditEntry } from '../../core/services/audit.service';

@Component({
  selector: 'app-admin-audit',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Journal d'audit</h1>
        <p class="text-slate-600 text-sm">
          Chaque écriture métier est tracée : acteur, action, entité, horodatage.
          Le journal est en ajout seul — aucune modification ni suppression n'est possible.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded">{{ error() }}</div>
      }

      <div class="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Action</label>
          <select
            [value]="actionFilter()"
            (change)="onFilter($any($event.target).value)"
            class="border rounded px-3 py-2 text-sm"
          >
            <option value="">Toutes</option>
            @for (action of actions(); track action) {
              <option [value]="action">{{ action }}</option>
            }
          </select>
        </div>
        <span class="text-sm text-slate-500">{{ total() }} entrée(s)</span>
      </div>

      <div class="bg-white rounded shadow overflow-x-auto" data-testid="audit-table">
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Horodatage</th>
              <th class="px-4 py-2">Action</th>
              <th class="px-4 py-2">Entité</th>
              <th class="px-4 py-2">Charge utile</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of entries(); track entry.id) {
              <tr class="border-t text-sm align-top">
                <td class="px-4 py-2 whitespace-nowrap">{{ entry.created_at | date:'short' }}</td>
                <td class="px-4 py-2 font-medium">{{ entry.action }}</td>
                <td class="px-4 py-2">{{ entry.entity }}</td>
                <td class="px-4 py-2 text-xs text-slate-600 max-w-md truncate" [title]="payload(entry)">
                  {{ payload(entry) }}
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Aucune entrée.</td></tr>
            }
          </tbody>
        </table>
      </div>

      <button
        (click)="loadMore()"
        [disabled]="entries().length >= total()"
        class="text-sm text-blue-600 hover:underline disabled:opacity-50"
      >
        Charger plus
      </button>
    </div>
  `,
})
export class AdminAuditComponent implements OnInit {
  private auditService = inject(AuditService);

  readonly entries = signal<AuditEntry[]>([]);
  readonly actions = signal<string[]>([]);
  readonly actionFilter = signal('');
  readonly total = signal(0);
  readonly error = signal('');

  ngOnInit(): void {
    this.auditService.listActions().subscribe({
      next: (body) => this.actions.set(body.actions),
    });
    this.load();
  }

  load(limit = 50): void {
    this.auditService.list({ action: this.actionFilter() || undefined, limit }).subscribe({
      next: (body) => {
        this.entries.set(body.items);
        this.total.set(body.total);
      },
      error: () => this.error.set("Impossible de charger le journal d'audit."),
    });
  }

  onFilter(action: string): void {
    this.actionFilter.set(action);
    this.load();
  }

  loadMore(): void {
    this.load(this.entries().length + 50);
  }

  payload(entry: AuditEntry): string {
    return JSON.stringify(entry.payload);
  }
}
