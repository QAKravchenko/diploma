import { test as base } from "@playwright/test";
import {
  AdminCourseDetailPage,
  AdminCoursesPage,
  CourseDetailPage,
  CoursesPage,
  DashboardPage,
  LessonPage,
  SignInPage,
  SignUpPage,
} from "@pages";

type PageFixtures = {
  signInPage: SignInPage;
  signUpPage: SignUpPage;
  coursesPage: CoursesPage;
  courseDetailPage: CourseDetailPage;
  dashboardPage: DashboardPage;
  lessonPage: LessonPage;
  adminCoursesPage: AdminCoursesPage;
  adminCourseDetailPage: AdminCourseDetailPage;
};

export const test = base.extend<PageFixtures>({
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
});
