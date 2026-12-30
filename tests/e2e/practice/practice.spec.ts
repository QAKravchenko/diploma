import {
  adminUser,
  createCourseTitle,
  fileSamples,
  sampleCode,
  sampleQuiz,
  studentUser,
} from "@data";
import { test } from "@fixtures";
import { DASHBOARD_TEXTS } from "@texts";

test.describe("JavaScript Runner, Homework & Attachments", () => {
  test.describe("JavaScript exercise runner", () => {
    test.use({ userToLogin: studentUser });

    test(
      "[E2E-0013] JavaScript runner handles wrong answer, syntax error, infinite loop timeout, and passing code",
      { tag: ["@e2e", "@javascript"] },
      async ({ adminApi, lessonPage, courseCleanup }) => {
        let courseId = "";
        let chapterId = "";

        await test.step("Seed course with JavaScript exercise and grant student access", async () => {
          courseId = await adminApi.createCourse({
            title: createCourseTitle("JS Runner"),
            published: true,
          });
          courseCleanup(courseId);
          chapterId = await adminApi.createChapter(courseId, {
            title: "JavaScript задача",
            published: true,
          });
          await adminApi.createCodeExercise(courseId, chapterId, sampleCode);
          await adminApi.grantAccess(courseId, studentUser.email);
        });

        await test.step("Run wrong solution, syntax error, infinite loop, and correct solution", async () => {
          await lessonPage.openLesson(courseId, chapterId);
          await lessonPage.openExercises();
          await lessonPage.codeExercise.run(sampleCode.wrongSolution, "wrong");
          await lessonPage.codeExercise.run(
            sampleCode.syntaxErrorSolution,
            "syntax-error",
          );
          await lessonPage.codeExercise.run(
            sampleCode.infiniteLoopSolution,
            "timeout",
          );
          await lessonPage.codeExercise.run(sampleCode.correctSolution, "pass");
          await lessonPage.codeExercise.expectPassed();
        });
      },
    );
  });

  test.describe("Homework review & completion rules", () => {
    test.use({ userToLogin: studentUser });

    test(
      "[E2E-0014] Reading alone stays 0%; homework submit -> revision -> resubmit -> accept completes course (100%)",
      { tag: ["@e2e", "@homework", "@completion"] },
      async ({ adminApi, lessonPage, dashboardPage, courseCleanup }) => {
        const courseTitle = createCourseTitle("Homework");
        const feedback = "Додайте негативний сценарій";
        let courseId = "";
        let chapterId = "";

        await test.step("Seed course with quiz and homework via API", async () => {
          courseId = await adminApi.createCourse({
            title: courseTitle,
            published: true,
          });
          courseCleanup(courseId);
          chapterId = await adminApi.createChapter(courseId, {
            title: "Домашня робота",
            homework: "Опишіть позитивний та негативний тест-кейси.",
            published: true,
          });
          await adminApi.createQuiz(courseId, chapterId, sampleQuiz);
          await adminApi.grantAccess(courseId, studentUser.email);
        });

        await test.step("Mark notes read and verify completion is still 0% before quiz and HW", async () => {
          await lessonPage.openLesson(courseId, chapterId);
          await lessonPage.markNotesRead();
          await dashboardPage.open();
          await dashboardPage.expectCourseProgress(
            courseTitle,
            0,
            DASHBOARD_TEXTS.statusInProgress,
          );
        });

        await test.step("Pass quiz and submit initial homework", async () => {
          await lessonPage.openLesson(courseId, chapterId);
          await lessonPage.openExercises();
          await lessonPage.quiz.submit(sampleQuiz.correctOption, true);
          await lessonPage.openHomework();
          await lessonPage.homework.submit("Перша версія ДЗ");
        });

        await test.step("Admin sends revision with feedback, student resubmits", async () => {
          await adminApi.reviewHomework(courseId, "REVISION", feedback);
          await lessonPage.reload();
          await lessonPage.openHomework();
          await lessonPage.homework.expectRevision(feedback);
          await lessonPage.homework.submit(
            "Позитивний та негативний кейси",
            true,
          );
        });

        await test.step("Admin accepts homework and course completion reaches 100%", async () => {
          await adminApi.reviewHomework(courseId, "ACCEPTED", "Прийнято!");
          await lessonPage.reload();
          await lessonPage.openHomework();
          await lessonPage.homework.expectAccepted();
          await dashboardPage.open();
          await dashboardPage.expectCourseProgress(
            courseTitle,
            100,
            DASHBOARD_TEXTS.statusCompleted,
          );
        });
      },
    );
  });

  test.describe("Course file attachments", () => {
    test.use({
      userToLogin: adminUser,
      ignoredConsoleErrors: [/Failed to load resource.*status of 400/],
    });

    test(
      "[E2E-0015] Admin uploads valid file, rejects invalid extension/empty file, and verifies downloaded content",
      { tag: ["@e2e", "@files", "@validation"] },
      async ({
        adminApi,
        adminCourseDetailPage,
        lessonPage,
        courseCleanup,
      }) => {
        let courseId = "";
        let chapterId = "";

        await test.step("Seed course and published chapter via API", async () => {
          courseId = await adminApi.createCourse({
            title: createCourseTitle("Attachments"),
            published: true,
          });
          courseCleanup(courseId);
          chapterId = await adminApi.createChapter(courseId, {
            title: "Розділ з файлом",
            published: true,
          });
        });

        await test.step("Reject disallowed .exe extension and empty file (400)", async () => {
          await adminCourseDetailPage.openCourse(courseId);
          await adminCourseDetailPage.uploadInvalidFile(
            fileSamples.invalidExe,
            fileSamples.invalidExe.expectedError,
          );
          await adminCourseDetailPage.uploadInvalidFile(
            fileSamples.emptyTxt,
            fileSamples.emptyTxt.expectedError,
          );
        });

        await test.step("Upload valid file and verify exact downloaded content", async () => {
          await adminCourseDetailPage.uploadFile(fileSamples.validTxt);
          await lessonPage.openLesson(courseId, chapterId);
          await lessonPage.expectDownloadedFileContent(
            fileSamples.validTxt.name,
            fileSamples.validTxt.content,
          );
        });
      },
    );
  });
});
