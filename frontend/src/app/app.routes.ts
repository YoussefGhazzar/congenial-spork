import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin'])],
    canActivateChild: [authGuard, roleGuard(['admin'])],
    loadComponent: () => import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
    children: [
      {
        path: 'rooms',
        loadComponent: () => import('./features/admin/admin-rooms.component').then((m) => m.AdminRoomsComponent),
      },
      {
        path: 'exams',
        loadComponent: () => import('./features/admin/admin-exams.component').then((m) => m.AdminExamsComponent),
      },
    ],
  },
  {
    path: 'teacher',
    canActivate: [authGuard, roleGuard(['teacher', 'admin'])],
    loadComponent: () => import('./features/teacher/teacher-dashboard.component').then((m) => m.TeacherDashboardComponent),
  },
  {
    path: 'orchestrator',
    canActivate: [authGuard, roleGuard(['admin', 'teacher'])],
    loadComponent: () => import('./features/orchestrator/orchestrator.component').then((m) => m.OrchestratorComponent),
  },
  {
    path: 'student',
    canActivate: [authGuard, roleGuard(['student', 'teacher', 'admin'])],
    loadComponent: () => import('./features/student/student-dashboard.component').then((m) => m.StudentDashboardComponent),
  },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' },
];
