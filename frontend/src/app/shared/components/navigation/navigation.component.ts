import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="bg-blue-700 text-white px-6 py-3 shadow">
      <div class="max-w-6xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-6">
          <a routerLink="/" class="text-lg font-semibold">EduMind AI</a>

          <ng-container *ngIf="authService.isAuthenticated()">
            <a *ngIf="authService.hasRole('admin')" routerLink="/admin" class="hover:underline">Admin</a>
            <a *ngIf="authService.hasRole('supervisor') || authService.hasRole('admin')" routerLink="/supervisor" class="hover:underline">Supervision</a>
            <a *ngIf="authService.hasRole('teacher')" routerLink="/teacher" class="hover:underline">Enseignant</a>
            <a *ngIf="authService.hasRole('teacher')" routerLink="/teacher/knowledge" class="hover:underline">Base de cours</a>
            <a *ngIf="authService.hasRole('teacher')" routerLink="/teacher/assistants" class="hover:underline">Assistants</a>
            <a *ngIf="authService.hasRole('admin') || authService.hasRole('teacher')" routerLink="/orchestrator" class="hover:underline">Orchestrateur</a>
            <a *ngIf="authService.hasRole('admin') || authService.hasRole('teacher')" routerLink="/proctoring" class="hover:underline">Surveillance</a>
            <a *ngIf="authService.hasRole('student')" routerLink="/student" class="hover:underline">Étudiant</a>
            <a *ngIf="authService.hasRole('student')" routerLink="/student/knowledge" class="hover:underline">Connaissances</a>
            <a *ngIf="authService.hasRole('student')" routerLink="/student/tutor" class="hover:underline">Tuteur</a>
          </ng-container>
        </div>

        <div class="flex items-center gap-4">
          <span *ngIf="authService.user() as u" class="text-sm opacity-90">
            {{ u.full_name }} ({{ u.role }})
          </span>
          <button
            *ngIf="authService.isAuthenticated()"
            (click)="authService.logout()"
            class="text-sm bg-white text-blue-700 px-3 py-1 rounded hover:bg-blue-50"
          >
            Déconnexion
          </button>
        </div>
      </div>
    </nav>
  `,
})
export class NavigationComponent {
  constructor(public authService: AuthService) {}
}
