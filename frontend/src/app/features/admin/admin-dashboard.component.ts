/* Admin dashboard shell with links to Block 1 management pages. */
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto">
      <h1 class="text-2xl font-bold mb-4">Tableau de bord administrateur</h1>
      <p class="text-slate-700 mb-6">
        Bienvenue {{ user()?.full_name }} — rôle : {{ user()?.role }}
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a routerLink="/admin/rooms" class="bg-white rounded shadow p-4 hover:shadow-md transition">
          <h2 class="font-semibold mb-2 text-blue-700">Salles</h2>
          <p class="text-sm text-slate-600">Consulter les salles, filtrer par bâtiment/capacité et vérifier la disponibilité.</p>
        </a>

        <a routerLink="/admin/exams" class="bg-white rounded shadow p-4 hover:shadow-md transition">
          <h2 class="font-semibold mb-2 text-blue-700">Examens</h2>
          <p class="text-sm text-slate-600">Créer des examens, affecter les étudiants, afficher le plan de salle et exporter le CSV.</p>
        </a>

        <a routerLink="/admin" class="bg-white rounded shadow p-4 hover:shadow-md transition">
          <h2 class="font-semibold mb-2 text-blue-700">Surveillance</h2>
          <p class="text-sm text-slate-600">Consulter la file d'incidents (à venir).</p>
        </a>
      </div>

      <router-outlet></router-outlet>
    </div>
  `,
})
export class AdminDashboardComponent {
  private authService = inject(AuthService);
  user = this.authService.user;
}
