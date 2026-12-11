import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface DemoAccount {
  label: string;
  role: string;
  email: string;
  password: string;
  icon: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="app-bg flex min-h-screen">
      <!-- Brand panel -->
      <aside class="relative hidden w-[46%] max-w-2xl flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 p-12 text-white lg:flex">
        <div class="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-white/10 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-mint-400/20 blur-3xl"></div>
        <div class="pointer-events-none absolute inset-0 opacity-[0.07]" style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 44px 44px;"></div>

        <div class="relative flex items-center gap-3">
          <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342" />
            </svg>
          </span>
          <div>
            <p class="font-display text-xl font-extrabold tracking-tight">EduMind AI</p>
            <p class="text-xs font-medium text-brand-100">Plateforme éducative intelligente</p>
          </div>
        </div>

        <div class="relative max-w-md animate-fade-up">
          <span class="badge bg-white/15 text-white backdrop-blur">
            <span class="dot bg-mint-400"></span> Cycle d'examen de bout en bout
          </span>
          <h2 class="mt-5 font-display text-4xl font-extrabold leading-[1.15]">
            Gérez vos examens<br />avec l'aide de l'IA.
          </h2>
          <p class="mt-4 text-base leading-relaxed text-brand-100">
            Planification, surveillance, tutorat et analyse réunis dans un espace clair —
            pour les administrateurs, les enseignants et les étudiants.
          </p>

          <ul class="mt-8 space-y-3">
            @for (feature of features; track feature.title) {
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                </span>
                <div>
                  <p class="text-sm font-semibold">{{ feature.title }}</p>
                  <p class="text-xs text-brand-100/80">{{ feature.description }}</p>
                </div>
              </li>
            }
          </ul>
        </div>

        <div class="relative grid grid-cols-3 gap-3">
          <div class="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p class="font-display text-2xl font-extrabold">4</p>
            <p class="mt-0.5 text-xs text-brand-100">espaces dédiés</p>
          </div>
          <div class="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p class="font-display text-2xl font-extrabold">IA</p>
            <p class="mt-0.5 text-xs text-brand-100">orchestration</p>
          </div>
          <div class="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p class="font-display text-2xl font-extrabold">100%</p>
            <p class="mt-0.5 text-xs text-brand-100">traçable</p>
          </div>
        </div>
      </aside>

      <!-- Form panel -->
      <main class="flex w-full flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div class="w-full max-w-[26rem] animate-fade-up">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342" /></svg>
            </span>
            <span class="font-display text-lg font-extrabold text-ink-900">EduMind<span class="text-brand-600"> AI</span></span>
          </div>

          <p class="eyebrow">Bienvenue</p>
          <h1 class="font-display text-[1.65rem] font-extrabold text-ink-900">Connexion à votre espace</h1>
          <p class="mt-2 text-sm text-ink-500">Accédez à votre tableau de bord selon votre rôle.</p>

          <div class="card mt-7 p-6 sm:p-7">
            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
              <div>
                <label class="label" for="email">Adresse e-mail</label>
                <div class="relative">
                  <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" /></svg>
                  <input id="email" type="email" formControlName="email" class="input pl-10" placeholder="vous@edumind.demo" autocomplete="email" />
                </div>
              </div>
              <div>
                <label class="label" for="password">Mot de passe</label>
                <div class="relative">
                  <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>
                  <input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" class="input px-10" placeholder="Votre mot de passe" autocomplete="current-password" />
                  <button type="button" (click)="showPassword.set(!showPassword())" class="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 transition hover:text-ink-700" [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                    @if (showPassword()) {
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.243 4.243L9.879 9.879" /></svg>
                    } @else {
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                    }
                  </button>
                </div>
              </div>

              @if (error()) {
                <div class="alert-error">
                  <svg class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" /></svg>
                  <span>{{ error() }}</span>
                </div>
              }

              <button type="submit" [disabled]="loginForm.invalid || loading()" class="btn-primary w-full !py-3">
                @if (loading()) {
                  <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"></path></svg>
                  <span>Connexion en cours…</span>
                } @else {
                  <span>Se connecter</span>
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" /></svg>
                }
              </button>
            </form>

            <div class="mt-6 border-t border-ink-100 pt-5">
              <p class="mb-3 text-[0.7rem] font-bold uppercase tracking-wider text-ink-400">Comptes de démonstration</p>
              <div class="grid grid-cols-1 gap-2">
                @for (account of demoAccounts; track account.email) {
                  <button
                    type="button"
                    (click)="fillDemo(account.email, account.password)"
                    class="group flex items-center justify-between gap-2 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2.5 text-left transition hover:border-brand-200 hover:bg-brand-50"
                  >
                    <span class="flex items-center gap-2.5">
                      <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                        @switch (account.icon) {
                          @case ('shield') { <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0 1 12 2.714Z" /></svg> }
                          @case ('book') { <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" /></svg> }
                          @case ('cap') { <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342" /></svg> }
                        }
                      </span>
                      <span class="min-w-0">
                        <span class="block text-sm font-semibold text-ink-800 group-hover:text-brand-700">{{ account.label }}</span>
                        <span class="block truncate text-xs text-ink-400">{{ account.email }}</span>
                      </span>
                    </span>
                    <span class="text-xs font-semibold text-ink-400 transition group-hover:text-brand-600">Utiliser</span>
                  </button>
                }
              </div>
            </div>
          </div>

          <p class="mt-6 text-center text-xs text-ink-400">
            Prototype de démonstration — aucun identifiant réel n'est requis.
          </p>
        </div>
      </main>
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
  showPassword = signal(false);

  readonly features = [
    { title: 'Planification assistée', description: 'L’orchestrateur propose un plan validé par un humain.' },
    { title: 'Surveillance éthique', description: 'Des signaux non biométriques, décidés par un superviseur.' },
    { title: 'Tutorat socratique', description: 'Un accompagnement ancré dans les supports du cours.' },
  ];

  readonly demoAccounts: DemoAccount[] = [
    { label: 'Administrateur', role: 'admin', email: 'admin@edumind.demo', password: 'demo-admin-48', icon: 'shield' },
    { label: 'Enseignant', role: 'teacher', email: 'teacher@edumind.demo', password: 'demo-teacher-48', icon: 'book' },
    { label: 'Étudiant', role: 'student', email: 'student@edumind.demo', password: 'demo-student-48', icon: 'cap' },
  ];

  fillDemo(email: string, password: string): void {
    this.loginForm.patchValue({ email, password });
    this.error.set(null);
  }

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
