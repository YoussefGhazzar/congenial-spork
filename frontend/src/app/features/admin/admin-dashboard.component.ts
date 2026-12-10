import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6">
      <h1 class="text-2xl font-bold mb-4">Tableau de bord administrateur</h1>
      <p class="text-slate-700">
        Bienvenue {{ user()?.full_name }} — rôle : {{ user()?.role }}
      </p>
      <div class="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-2">Examens</h2>
          <p class="text-sm text-slate-600">Créer et gérer les examens.</p>
        </div>
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-2">Surveillance</h2>
          <p class="text-sm text-slate-600">Consulter la file d'incidents.</p>
        </div>
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-2">Audit</h2>
          <p class="text-sm text-slate-600">Historique des actions.</p>
        </div>
      </div>
    </div>
  `,
})
export class AdminDashboardComponent {
  private authService = inject(AuthService);
  user = this.authService.user;
}
