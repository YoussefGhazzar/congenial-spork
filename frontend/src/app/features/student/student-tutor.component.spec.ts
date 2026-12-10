import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { StudentTutorComponent } from './student-tutor.component';
import { environment } from '../../../environments/environment';
import { Course } from '../../core/models/learning.model';
import { TutorConversationView, TutorTurnResponse } from '../../core/models/tutor.model';

describe('StudentTutorComponent', () => {
  let component: StudentTutorComponent;
  let fixture: ComponentFixture<StudentTutorComponent>;
  let http: HttpTestingController;

  const courses: Course[] = [
    { id: 'c1', code: 'DB201', title: 'Bases de données', description: 'SQL', documents: 2 },
  ];

  const conversation: TutorConversationView = {
    id: 'conv1',
    course_id: 'c1',
    assistant_id: null,
    title: 'Tutorat — DB201',
    socratic_state: 'scaffold',
    messages: [
      {
        id: 'm1',
        role: 'tutor',
        content: '## Stratégie pédagogique : SCAFFOLD\nL’étudiant est bloqué. Donnez UN indice…',
        citations: [
          { document_title: 'course.pdf', page: 1, snippet: 'Une clé étrangère…' },
        ],
        state_after: 'scaffold',
        created_at: '2026-12-10T10:00:00Z',
      },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentTutorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentTutorComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should create and load the course picker', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/learning/courses`).flush(courses);
    expect(component.selectedCourseId()).toBe('c1');
  });

  it('should start a conversation with a grounded opening turn', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/learning/courses`).flush(courses);

    component.start();
    const req = http.expectOne(`${environment.apiUrl}/tutor/conversations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ course_id: 'c1' });
    req.flush(conversation);

    expect(component.conversation()?.socratic_state).toBe('scaffold');
    expect(component.conversation()?.messages[0].citations.length).toBe(1);
    expect(component.loading()).toBe(false);
  });

  it('should send a message and append the tutor reply + citations', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/learning/courses`).flush(courses);
    component.start();
    http.expectOne(`${environment.apiUrl}/tutor/conversations`).flush(conversation);

    component.draft.set('La clé étrangère référence la clé primaire');
    component.send();
    const req = http.expectOne(
      `${environment.apiUrl}/tutor/conversations/conv1/messages`
    );
    expect(req.request.body).toEqual({ text: 'La clé étrangère référence la clé primaire' });

    const turn: TutorTurnResponse = {
      quality: 'partial',
      socratic_state: 'clarify',
      reply: '## Stratégie pédagogique : CLARIFY\nQuestion plus précise…',
      citations: [{ document_title: 'course.pdf', page: 1, snippet: '…' }],
    };
    req.flush(turn);

    const messages = component.conversation()?.messages ?? [];
    expect(messages.length).toBe(3); // opening + student + tutor reply
    expect(messages[1].role).toBe('student');
    expect(messages[2].content).toContain('CLARIFY');
    expect(component.conversation()?.socratic_state).toBe('clarify');
    expect(component.draft()).toBe('');
  });

  it('should load the FSRS review plan with urgency', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/learning/courses`).flush(courses);

    component.loadReviewPlan();
    const req = http.expectOne(`${environment.apiUrl}/tutor/courses/c1/review-plan`);
    req.flush({
      course_id: 'c1',
      concepts: [
        { concept: 'SQL', score: 20, fsrs_rating: 1, stability_days: 0.4, due: '2026-12-11T10:00:00Z' },
      ],
      urgency: {
        forgetting_cost: 0.0,
        urgency: 'low',
        due_count: 1,
        total_cards: 1,
        recommendation: 'Quelques notions à revoir.',
      },
    });

    expect(component.reviewPlan()?.concepts[0].fsrs_rating).toBe(1);
    expect(component.reviewPlan()?.urgency.recommendation).toContain('revoir');
  });

  it('should generate a personalized exercise', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/learning/courses`).flush(courses);

    component.generateExercise();
    const req = http.expectOne(`${environment.apiUrl}/tutor/courses/c1/exercise`);
    expect(req.request.method).toBe('POST');
    req.flush({
      exercise: 'Explique avec tes mots…',
      target_concept: 'SQL',
      grounded: true,
      citation: { document_title: 'course.pdf', page: 1, snippet: '…' },
      student_mastery: 0.2,
    });

    expect(component.exercise()?.target_concept).toBe('SQL');
    expect(component.exercise()?.grounded).toBe(true);
  });
});
