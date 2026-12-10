import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6">
      <h1 class="text-2xl font-bold mb-4">Tableau de bord enseignant</h1>
      <p class="text-slate-700">Bienvenue {{ user()?.full_name }} — rôle : {{ user()?.role }}</p>
      <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-2">Mes cours</h2>
          <p class="text-sm text-slate-600">Gérer le contenu pédagogique.</p>
        </div>
        <div class="bg-white rounded shadow p-4">
          <h2 class="font-semibold mb-2">Examens</h2>
          <p class="text-sm text-slate-600">Visualiser les examens et résultats.</p>
        </div>
      </div>
    </div>
  `,
})
export class TeacherDashboardComponent {
  private authService = inject(AuthService);
  user = this.authService.user;
}
