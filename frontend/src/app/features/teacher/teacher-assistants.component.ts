/* Teacher: managed course assistants (LAMB pattern) — configure tutor behaviour. */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LearningService } from '../../core/services/learning.service';
import { TutorService } from '../../core/services/tutor.service';
import { Course } from '../../core/models/learning.model';
import { TeacherAssistantView } from '../../core/models/tutor.model';

@Component({
  selector: 'app-teacher-assistants',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-bold mb-1">Assistants pédagogiques</h1>
        <p class="text-slate-600 text-sm">
          Configurez un tuteur pour un cours : niveau, instructions pédagogiques, capacités autorisées.
          Les étudiants inscrits l'utilisent pour leurs séances de tutorat.
        </p>
      </div>

      @if (error()) {
        <div class="bg-red-50 text-red-700 p-3 rounded" data-testid="assistant-error">{{ error() }}</div>
      }

      <!-- Create form -->
      <form (ngSubmit)="create()" class="bg-white rounded shadow p-4 grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="assistant-form">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Cours</label>
          <select [value]="formCourseId()" (change)="formCourseId.set($any($event.target).value)" class="w-full border rounded px-3 py-2 text-sm">
            @for (course of courses(); track course.id) {
              <option [value]="course.id">{{ course.code }} — {{ course.title }}</option>
            }
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Nom de l'assistant</label>
          <input type="text" [value]="formName()" (input)="formName.set($any($event.target).value)" class="w-full border rounded px-3 py-2 text-sm" placeholder="Tuteur SQL" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Niveau</label>
          <select [value]="formLevel()" (change)="formLevel.set($any($event.target).value)" class="w-full border rounded px-3 py-2 text-sm">
            <option value="beginner">Débutant</option>
            <option value="intermediate">Intermédiaire</option>
            <option value="advanced">Avancé</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Capacités autorisées</label>
          <div class="flex flex-wrap gap-3 text-sm">
            @for (capability of allCapabilities; track capability) {
              <label class="flex items-center gap-1">
                <input type="checkbox" [checked]="formCapabilities().includes(capability)" (change)="toggleCapability(capability)" />
                {{ capability }}
              </label>
            }
          </div>
        </div>
        <div class="md:col-span-2">
          <label class="block text-xs font-medium text-slate-600 mb-1">Instructions pédagogiques</label>
          <textarea [value]="formInstructions()" (input)="formInstructions.set($any($event.target).value)" rows="2" class="w-full border rounded px-3 py-2 text-sm" placeholder="Toujours donner un exemple concret de table."></textarea>
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button type="submit" [disabled]="!formName().trim() || creating()" class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded disabled:opacity-50">
            {{ creating() ? 'Création…' : 'Créer l’assistant' }}
          </button>
        </div>
      </form>

      <!-- List -->
      <div class="bg-white rounded shadow overflow-x-auto" data-testid="assistant-list">
        <table class="min-w-full">
          <thead>
            <tr class="bg-slate-100 text-left text-sm font-semibold text-slate-700">
              <th class="px-4 py-2">Nom</th>
              <th class="px-4 py-2">Cours</th>
              <th class="px-4 py-2">Niveau</th>
              <th class="px-4 py-2">Capacités</th>
              <th class="px-4 py-2">Socratique</th>
              <th class="px-4 py-2">Actif</th>
            </tr>
          </thead>
          <tbody>
            @for (assistant of assistants(); track assistant.id) {
              <tr class="border-t text-sm">
                <td class="px-4 py-2 font-medium">{{ assistant.name }}</td>
                <td class="px-4 py-2">{{ assistant.course_code }}</td>
                <td class="px-4 py-2 capitalize">{{ assistant.difficulty_level }}</td>
                <td class="px-4 py-2 text-xs text-slate-500">{{ assistant.allowed_capabilities.join(', ') }}</td>
                <td class="px-4 py-2">{{ assistant.socratic_mode ? 'oui' : 'non' }}</td>
                <td class="px-4 py-2">
                  <button (click)="toggleActive(assistant)" class="text-blue-600 hover:underline">
                    {{ assistant.active ? 'Désactiver' : 'Activer' }}
                  </button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">Aucun assistant configuré.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TeacherAssistantsComponent implements OnInit {
  private learningService = inject(LearningService);
  private tutorService = inject(TutorService);

  readonly allCapabilities = ['explain', 'quiz', 'socratic', 'exercise'];
  readonly courses = signal<Course[]>([]);
  readonly assistants = signal<TeacherAssistantView[]>([]);
  readonly formCourseId = signal('');
  readonly formName = signal('');
  readonly formLevel = signal('intermediate');
  readonly formInstructions = signal('');
  readonly formCapabilities = signal<string[]>(['explain', 'socratic']);
  readonly creating = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.learningService.listCourses().subscribe((courses) => {
      this.courses.set(courses);
      if (courses.length) this.formCourseId.set(courses[0].id);
    });
    this.load();
  }

  load(): void {
    this.tutorService.listAssistants().subscribe({
      next: (body) => this.assistants.set(body.items),
    });
  }

  toggleCapability(capability: string): void {
    this.formCapabilities.update((list) =>
      list.includes(capability)
        ? list.filter((c) => c !== capability)
        : [...list, capability]
    );
  }

  create(): void {
    const courseId = this.formCourseId();
    const name = this.formName().trim();
    if (!courseId || !name) return;
    this.creating.set(true);
    this.error.set('');
    this.tutorService
      .createAssistant({
        course_id: courseId,
        name,
        difficulty_level: this.formLevel() as 'beginner' | 'intermediate' | 'advanced',
        teaching_instructions: this.formInstructions() || undefined,
        allowed_capabilities: this.formCapabilities(),
        socratic_mode: true,
      })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.formName.set('');
          this.load();
        },
        error: (err) => {
          this.creating.set(false);
          const code = err?.error?.error?.code;
          this.error.set(
            code === 'ASSISTANT_EXISTS'
              ? 'Un assistant porte déjà ce nom pour ce cours.'
              : code === 'INVALID_CAPABILITY'
                ? 'Capacité inconnue.'
                : 'La création a échoué.'
          );
        },
      });
  }

  toggleActive(assistant: TeacherAssistantView): void {
    this.tutorService
      .updateAssistant(assistant.id, { active: !assistant.active })
      .subscribe({ next: () => this.load() });
  }
}
