import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div class="w-full max-w-md bg-white rounded-lg shadow p-8">
        <h1 class="text-2xl font-bold mb-2 text-slate-900">EduMind AI</h1>
        <p class="text-slate-600 mb-6">Connexion au prototype</p>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              formControlName="email"
              class="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="admin&#64;edumind.demo"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
            <input
              type="password"
              formControlName="password"
              class="w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
            />
          </div>

          <div *ngIf="error()" class="text-red-600 text-sm">{{ error() }}</div>

          <button
            type="submit"
            [disabled]="loginForm.invalid || loading()"
            class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50"
          >
            {{ loading() ? 'Connexion...' : 'Se connecter' }}
          </button>
        </form>

        <div class="mt-6 text-xs text-slate-500">
          <p>Comptes de démonstration :</p>
          <ul class="mt-1 space-y-0.5">
            <li>admin&#64;edumind.demo / demo-admin-48</li>
            <li>teacher&#64;edumind.demo / demo-teacher-48</li>
            <li>student&#64;edumind.demo / demo-student-48</li>
          </ul>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  loading = signal(false);
  error = signal<string | null>(null);

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.loading.set(true);
    this.error.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.authService.login({ email, password }).subscribe({
      next: (user) => {
        this.router.navigate([this.roleHome(user.role)]);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error?.message ?? 'Échec de la connexion.');
      },
    });
  }

  private roleHome(role?: string): string {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'teacher':
        return '/teacher';
      case 'student':
        return '/student';
      case 'supervisor':
        return '/supervisor';
      default:
        return '/login';
    }
  }
}
