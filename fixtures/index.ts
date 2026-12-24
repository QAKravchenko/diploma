import { mergeTests, test as base } from "@playwright/test";
import { LmsApiClient } from "@api";
import { adminUser, studentUser } from "@data";
import { AdminCourseDetailPage } from "@pages/AdminCourseDetailPage";
import { AdminCoursesPage } from "@pages/AdminCoursesPage";
import { CourseDetailPage } from "@pages/CourseDetailPage";
import { CoursesPage } from "@pages/CoursesPage";
import { DashboardPage } from "@pages/DashboardPage";
import { LessonPage } from "@pages/LessonPage";
import { SignInPage } from "@pages/SignInPage";
import { SignUpPage } from "@pages/SignUpPage";
import { authTest, ensureAuthState } from "./auth";
import { consoleTest } from "./console";

type AppFixtures = {
  signInPage: SignInPage;
  signUpPage: SignUpPage;
  coursesPage: CoursesPage;
  courseDetailPage: CourseDetailPage;
  dashboardPage: DashboardPage;
  lessonPage: LessonPage;
  adminCoursesPage: AdminCoursesPage;
  adminCourseDetailPage: AdminCourseDetailPage;
  guestApi: LmsApiClient;
  browserApi: LmsApiClient;
  adminApi: LmsApiClient;
  studentApi: LmsApiClient;
  courseCleanup: (courseId: string) => void;
};

const appTest = base.extend<AppFixtures>({
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  signUpPage: async ({ page }, use) => {
    await use(new SignUpPage(page));
  },
  coursesPage: async ({ page }, use) => {
    await use(new CoursesPage(page));
  },
  courseDetailPage: async ({ page }, use) => {
    await use(new CourseDetailPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  lessonPage: async ({ page }, use) => {
    await use(new LessonPage(page));
  },
  adminCoursesPage: async ({ page }, use) => {
    await use(new AdminCoursesPage(page));
  },
  adminCourseDetailPage: async ({ page }, use) => {
    await use(new AdminCourseDetailPage(page));
  },

  guestApi: async ({ playwright, baseURL }, use) => {
    const origin = baseURL || "http://localhost:3000";
    const ctx = await playwright.request.newContext({ baseURL: origin });
    try {
      await use(new LmsApiClient(ctx, origin));
    } finally {
      await ctx.dispose();
    }
  },

  browserApi: async ({ context, baseURL }, use) => {
    const origin = baseURL || "http://localhost:3000";
    await use(new LmsApiClient(context.request, origin));
  },

  adminApi: async ({ playwright, baseURL }, use) => {
    const origin = baseURL || "http://localhost:3000";
    const storageState = await ensureAuthState(
      playwright.request,
      origin,
      adminUser,
    );
    const ctx = await playwright.request.newContext({
      baseURL: origin,
      storageState,
    });
    try {
      await use(new LmsApiClient(ctx, origin));
    } finally {
      await ctx.dispose();
    }
  },

  studentApi: async ({ playwright, baseURL }, use) => {
    const origin = baseURL || "http://localhost:3000";
    const storageState = await ensureAuthState(
      playwright.request,
      origin,
      studentUser,
    );
    const ctx = await playwright.request.newContext({
      baseURL: origin,
      storageState,
    });
    try {
      await use(new LmsApiClient(ctx, origin));
    } finally {
      await ctx.dispose();
    }
  },

  courseCleanup: async ({ adminApi }, use) => {
    const courseIds: string[] = [];
    await use((id) => courseIds.push(id));

    for (const id of [...courseIds].reverse()) {
      await adminApi.deleteCourse(id);
    }
  },
});

export const test = mergeTests(appTest, authTest, consoleTest);
export { expect } from "@playwright/test";
