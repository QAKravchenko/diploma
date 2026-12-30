import type { APIRequestContext } from "@playwright/test";
import type {
  CodeData,
  FilePayload,
  QuizData,
  UserCredentials,
} from "@data";
import { AttachmentController } from "./AttachmentController";
import { AuthController } from "./AuthController";
import { ChapterController } from "./ChapterController";
import { CourseController } from "./CourseController";
import { ExerciseController } from "./ExerciseController";
import { ReviewController } from "./ReviewController";

export class LmsApiClient {
  readonly auth: AuthController;
  readonly courses: CourseController;
  readonly chapters: ChapterController;
  readonly exercises: ExerciseController;
  readonly attachments: AttachmentController;
  readonly reviews: ReviewController;

  constructor(request: APIRequestContext, origin: string) {
    this.auth = new AuthController(request, origin);
    this.courses = new CourseController(request, origin);
    this.chapters = new ChapterController(request, origin);
    this.exercises = new ExerciseController(request, origin);
    this.attachments = new AttachmentController(request, origin);
    this.reviews = new ReviewController(request, origin);
  }

  signIn(email: string, password: string): Promise<void> {
    return this.auth.signIn(email, password);
  }

  signUp(user: UserCredentials): Promise<void> {
    return this.auth.signUp(user);
  }

  isSessionActive(): Promise<boolean> {
    return this.auth.isSessionActive();
  }

  createCourse(input: {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
  }): Promise<string> {
    return this.courses.createCourse(input);
  }

  deleteCourse(courseId: string): Promise<void> {
    return this.courses.deleteCourse(courseId);
  }

  grantAccess(courseId: string, email: string): Promise<void> {
    return this.courses.grantAccess(courseId, email);
  }

  expectCreateCourseForbidden(title: string): Promise<void> {
    return this.courses.expectCreateCourseForbidden(title);
  }

  expectCoursePublicStatus(
    courseId: string,
    expectedStatus: 200 | 404,
  ): Promise<void> {
    return this.courses.expectCoursePublicStatus(courseId, expectedStatus);
  }

  createChapter(
    courseId: string,
    input: {
      title: string;
      notes?: string;
      homework?: string;
      published?: boolean;
    },
  ): Promise<string> {
    return this.chapters.createChapter(courseId, input);
  }

  expectChapterStatus(
    courseId: string,
    chapterId: string,
    status: 200 | 403,
  ): Promise<void> {
    return this.chapters.expectChapterStatus(courseId, chapterId, status);
  }

  createQuiz(
    courseId: string,
    chapterId: string,
    quiz: QuizData,
  ): Promise<void> {
    return this.exercises.createQuiz(courseId, chapterId, quiz);
  }

  createCodeExercise(
    courseId: string,
    chapterId: string,
    exercise: CodeData,
  ): Promise<void> {
    return this.exercises.createCodeExercise(courseId, chapterId, exercise);
  }

  uploadFile(courseId: string, file: FilePayload): Promise<string> {
    return this.attachments.uploadFile(courseId, file);
  }

  expectFileStatus(
    courseId: string,
    fileId: string,
    status: 200 | 403,
  ): Promise<void> {
    return this.attachments.expectFileStatus(courseId, fileId, status);
  }

  expectFileContent(
    courseId: string,
    fileId: string,
    expectedContent: string,
  ): Promise<void> {
    return this.attachments.expectFileContent(
      courseId,
      fileId,
      expectedContent,
    );
  }

  reviewHomework(
    courseId: string,
    status: "REVISION" | "ACCEPTED",
    feedback: string,
  ): Promise<void> {
    return this.reviews.reviewHomework(courseId, status, feedback);
  }
}
