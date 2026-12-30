import { expect, type APIRequestContext } from "@playwright/test";
import type { CodeData, QuizData } from "@data";

export class ExerciseController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

  async createQuiz(
    courseId: string,
    chapterId: string,
    quiz: QuizData,
  ): Promise<void> {
    const res = await this.request.post(
      `/api/courses/${courseId}/chapters/${chapterId}/exercises`,
      {
        headers: this.headers,
        data: {
          title: quiz.title,
          kind: "QUIZ",
          prompt: quiz.prompt,
          options: quiz.options,
          answer: quiz.correctIndex,
        },
      },
    );
    expect(res.status(), "Create quiz failed").toBe(201);
  }

  async createCodeExercise(
    courseId: string,
    chapterId: string,
    exercise: CodeData,
  ): Promise<void> {
    const res = await this.request.post(
      `/api/courses/${courseId}/chapters/${chapterId}/exercises`,
      {
        headers: this.headers,
        data: {
          title: exercise.title,
          kind: "CODE",
          prompt: exercise.prompt,
          starter: exercise.starter,
          tests: exercise.tests,
        },
      },
    );
    expect(res.status(), "Create code exercise failed").toBe(201);
  }
}
