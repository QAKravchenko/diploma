import {
  adminUser,
  createCourseTitle,
  fileSamples,
  sampleQuiz,
  studentUser,
} from "@data";
import { test } from "@fixtures";

test.describe("Chapters, Access Control & Quiz", () => {
  test.describe("Chapters ordering & student navigation", () => {
    test.use({ userToLogin: studentUser });

    test(
      "[E2E-0010] Student sees only published chapters in order and navigates forward/backward",
      { tag: ["@e2e", "@chapters"] },
      async ({ adminApi, lessonPage, courseCleanup }) => {
        let courseId = "";
        let firstChapterId = "";

        await test.step("Seed course with 2 published chapters and 1 draft chapter via API", async () => {
          courseId = await adminApi.createCourse({
            title: createCourseTitle("Chapters"),
            published: true,
          });
          courseCleanup(courseId);
          firstChapterId = await adminApi.createChapter(courseId, {
            title: "Розділ 1",
            published: true,
          });
          await adminApi.createChapter(courseId, {
            title: "Розділ 2",
            published: true,
          });
          await adminApi.createChapter(courseId, {
            title: "Прихована чернетка",
            published: false,
          });
          await adminApi.grantAccess(courseId, studentUser.email);
        });

        await test.step("Verify draft is hidden and navigate next and previous", async () => {
          await lessonPage.openLesson(courseId, firstChapterId);
          await lessonPage.expectChapterTitle("Розділ 1");
          await lessonPage.expectSidebarChapters(["Розділ 1", "Розділ 2"]);
          await lessonPage.expectChapterHidden("Прихована чернетка");

          await lessonPage.goToNextChapter();
          await lessonPage.expectChapterTitle("Розділ 2");

          await lessonPage.goToPreviousChapter();
          await lessonPage.expectChapterTitle("Розділ 1");
        });
      },
    );
  });

  test.describe("Admin access grant & revoke", () => {
    test.use({ userToLogin: adminUser });

    test(
      "[E2E-0011] Admin grants and revokes student access, gating private content and files",
      { tag: ["@e2e", "@access", "@security"] },
      async ({
        adminApi,
        studentApi,
        adminCourseDetailPage,
        courseCleanup,
      }) => {
        let courseId = "";
        let chapterId = "";
        let fileId = "";

        await test.step("Seed course with chapter and file via API", async () => {
          courseId = await adminApi.createCourse({
            title: createCourseTitle("Access"),
            published: true,
          });
          courseCleanup(courseId);
          chapterId = await adminApi.createChapter(courseId, {
            title: "Приватний урок",
            published: true,
          });
          fileId = await adminApi.uploadFile(courseId, fileSamples.validTxt);
        });

        await test.step("Verify unenrolled student gets 403 on chapter and file", async () => {
          await studentApi.expectChapterStatus(courseId, chapterId, 403);
          await studentApi.expectFileStatus(courseId, fileId, 403);
        });

        await test.step("Grant access by email and verify student gets 200", async () => {
          await adminCourseDetailPage.openCourse(courseId);
          await adminCourseDetailPage.addStudent(studentUser.email);
          await studentApi.expectChapterStatus(courseId, chapterId, 200);
          await studentApi.expectFileContent(
            courseId,
            fileId,
            fileSamples.validTxt.content,
          );
        });

        await test.step("Revoke access via confirmation dialog and verify 403 returns", async () => {
          await adminCourseDetailPage.revokeStudent(studentUser.email);
          await studentApi.expectChapterStatus(courseId, chapterId, 403);
          await studentApi.expectFileStatus(courseId, fileId, 403);
        });
      },
    );
  });

  test.describe("Quiz attempts & persistence", () => {
    test.use({ userToLogin: studentUser });

    test(
      "[E2E-0012] Student retries quiz from wrong to correct answer and result persists after reload",
      { tag: ["@e2e", "@quiz"] },
      async ({ adminApi, courseDetailPage, lessonPage, courseCleanup }) => {
        let courseId = "";

        await test.step("Seed course with a quiz chapter via API", async () => {
          courseId = await adminApi.createCourse({
            title: createCourseTitle("Quiz"),
            published: true,
          });
          courseCleanup(courseId);
          const chapterId = await adminApi.createChapter(courseId, {
            title: "Тестовий розділ",
            published: true,
          });
          await adminApi.createQuiz(courseId, chapterId, sampleQuiz);
        });

        await test.step("Self-enroll in course and open exercises tab", async () => {
          await courseDetailPage.openCourse(courseId);
          await courseDetailPage.enroll();
          await courseDetailPage.goToLearning();
          await lessonPage.openExercises();
        });

        await test.step("Submit wrong answer, retry with correct answer, and confirm persistence after reload", async () => {
          await lessonPage.submitQuiz(sampleQuiz.wrongOption, false);
          await lessonPage.submitQuiz(sampleQuiz.correctOption, true);
          await lessonPage.reload();
          await lessonPage.openExercises();
          await lessonPage.expectExercisePassed();
        });
      },
    );
  });
});
