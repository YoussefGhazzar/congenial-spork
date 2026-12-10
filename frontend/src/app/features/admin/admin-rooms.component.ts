/* Admin room list page with live API filters. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RoomsService, RoomFilters } from '../../core/services/rooms.service';
import { Room } from '../../core/models/room.model';

@Component({
  selector: 'app-admin-rooms',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto">
      <h1 class="text-2xl font-bold mb-4">Salles et disponibilité</h1>

      <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Bâtiment</label>
          <input type="text" formControlName="building" class="w-full border rounded px-3 py-2" placeholder="Sciences" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Capacité min.</label>
          <input type="number" formControlName="min_capacity" class="w-full border rounded px-3 py-2" placeholder="30" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Équipements</label>
          <input type="text" formControlName="features" class="w-full border rounded px-3 py-2" placeholder="pc, projector" />
        </div>
        <div class="flex items-end">
          <button type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded">
            Filtrer
          </button>
        </div>
      </form>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded mb-4">{{ error() }}</div>
      }

      @if (loading()) {
        <p class="text-slate-500">Chargement…</p>
      }

      @if (!loading() && rooms().length > 0) {
        <table class="min-w-full bg-white rounded shadow">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Code</th>
              <th class="px-4 py-2">Bâtiment</th>
              <th class="px-4 py-2">Capacité</th>
              <th class="px-4 py-2">Caméra</th>
              <th class="px-4 py-2">Équipements</th>
              <th class="px-4 py-2">Disponible</th>
            </tr>
          </thead>
          <tbody>
            @for (room of rooms(); track room.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2">{{ room.code }}</td>
                <td class="px-4 py-2">{{ room.building }}</td>
                <td class="px-4 py-2">{{ room.capacity }}</td>
                <td class="px-4 py-2">{{ room.camera ? 'Oui' : 'Non' }}</td>
                <td class="px-4 py-2">{{ room.features.join(', ') }}</td>
                <td class="px-4 py-2">
                  @if (room.available === true) {
                    <span class="text-green-600 font-medium">Libre</span>
                  } @else if (room.available === false) {
                    <span class="text-red-600 font-medium">Occupée</span>
                  } @else {
                    <span class="text-slate-400">—</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }

      @if (!loading() && rooms().length === 0 && !error()) {
        <p class="text-slate-500">Aucune salle ne correspond aux critères.</p>
      }
    </div>
  `,
})
export class AdminRoomsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private roomsService = inject(RoomsService);

  rooms = signal<Room[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  filterForm = this.fb.nonNullable.group({
    building: [''],
    min_capacity: [null as number | null],
    features: [''],
  });

  ngOnInit(): void {
    this.loadRooms();
  }

  applyFilters(): void {
    const raw = this.filterForm.getRawValue();
    const filters: RoomFilters = {
      building: raw.building || undefined,
      min_capacity: raw.min_capacity ?? undefined,
      features: raw.features || undefined,
    };
    this.loadRooms(filters);
  }

  private loadRooms(filters: RoomFilters = {}): void {
    this.loading.set(true);
    this.error.set(null);
    this.roomsService.listRooms(filters).subscribe({
      next: (rooms) => {
        this.rooms.set(rooms);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les salles.');
        this.loading.set(false);
      },
    });
  }
}
