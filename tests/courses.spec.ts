import { adminUser, createCourseTitle, demoCourse } from "@data";
import { test } from "@fixtures";

test.describe("Courses — CRUD & Public Catalog", () => {
  test.describe("Admin course lifecycle", () => {
    test.use({ userToLogin: adminUser });

    test(
      "[E2E-0008] Admin creates draft course, publishes, edits title, and deletes with confirmation",
      { tag: ["@e2e", "@courses", "@crud"] },
      async ({
        adminCoursesPage,
        adminCourseDetailPage,
        guestApi,
        courseCleanup,
      }) => {
        const draftTitle = createCourseTitle("CRUD");
        const updatedTitle = `${draftTitle} Edited`;
        let courseId = "";

        await test.step("Create unpublished draft course", async () => {
          await adminCoursesPage.open();
          courseId = await adminCoursesPage.createCourse({
            title: draftTitle,
            description: "Тестовий курс для перевірки CRUD",
            category: "Playwright",
            published: false,
          });
          courseCleanup(courseId);
        });

        await test.step("Verify draft course is hidden from public API (404)", async () => {
          await guestApi.expectCoursePublicStatus(courseId, 404);
        });

        await test.step("Publish and rename course, then verify public availability (200)", async () => {
          await adminCourseDetailPage.updateCourse({
            title: updatedTitle,
            published: true,
          });
          await guestApi.expectCoursePublicStatus(courseId, 200);
        });

        await test.step("Delete course via confirmation dialog", async () => {
          await adminCourseDetailPage.deleteCourse();
          await adminCoursesPage.expectCourseNotListed(updatedTitle);
        });
      },
    );
  });

  test.describe("Catalog search & empty state", () => {
    test(
      "[E2E-0009] Filter catalog by query and category, verify empty state and reset",
      { tag: ["@e2e", "@courses", "@search"] },
      async ({ coursesPage }) => {
        await test.step("Filter catalog by demo course title and category", async () => {
          await coursesPage.open();
          await coursesPage.filter({
            query: demoCourse.title,
            category: demoCourse.category,
          });
          await coursesPage.expectCourseVisible(demoCourse.title);
        });

        await test.step("Verify empty state on non-matching query and reset filters", async () => {
          await coursesPage.filter({
            query: "no-such-course-xyz-9999",
            category: "",
          });
          await coursesPage.expectEmptyState();
          await coursesPage.resetFilters();
          await coursesPage.expectCourseVisible(demoCourse.title);
        });
      },
    );
  });
});
