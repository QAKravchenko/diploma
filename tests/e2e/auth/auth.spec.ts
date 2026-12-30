import { createUniqueUser, studentUser } from "@data";
import { test } from "@fixtures";
import { invalidRegistrationCases } from "./sign-up.data";

test.describe("Registration", () => {
  test(
    "[E2E-0001] Register a new student with valid data and persist session cookie",
    { tag: ["@e2e", "@auth", "@smoke"] },
    async ({ signUpPage, dashboardPage }) => {
      const user = createUniqueUser("reg");

      await test.step("Open registration page", async () => {
        await signUpPage.open();
      });

      await test.step("Submit valid registration form", async () => {
        await signUpPage.register(user);
      });

      await test.step("Verify dashboard, empty state, and session cookie", async () => {
        await dashboardPage.expectOpened(user.name);
        await dashboardPage.expectEmptyState();
        await dashboardPage.header.expectSignedInAs(user.name);
        await dashboardPage.expectSessionCookieAttributes();
      });
    },
  );

  test.describe("Negative registration checks", () => {
    test.use({
      ignoredConsoleErrors: [/Failed to load resource.*status of 40[09]/],
    });

    test(
      "[E2E-0002] Reject registration with already existing email",
      { tag: ["@e2e", "@auth", "@negative"] },
      async ({ signUpPage }) => {
        const duplicate = {
          ...createUniqueUser("dup"),
          email: studentUser.email,
        };

        await test.step("Open registration page", async () => {
          await signUpPage.open();
        });

        await test.step("Submit duplicate email and verify 409 conflict", async () => {
          await signUpPage.expectDuplicateRegistration(duplicate);
        });
      },
    );

    invalidRegistrationCases.forEach((testCase) => {
      test(
        `[${testCase.id}] ${testCase.title}`,
        { tag: ["@e2e", "@auth", "@ddt", "@negative"] },
        async ({ signUpPage }) => {
          await test.step("Open registration page", async () => {
            await signUpPage.open();
          });

          await test.step(`Submit invalid data (${testCase.id})`, async () => {
            await signUpPage.expectInvalidRegistration(testCase);
          });
        },
      );
    });
  });
});

test.describe("Sign-in, Session & Roles", () => {
  test(
    "[E2E-0005] Sign in, keep session after reload, sign out, and protect dashboard",
    { tag: ["@e2e", "@auth", "@smoke"] },
    async ({ guestApi, signInPage, dashboardPage }) => {
      const user = createUniqueUser("session");

      await test.step("Create fresh student via API", async () => {
        await guestApi.signUp(user);
      });

      await test.step("Sign in via UI and verify session persists after reload", async () => {
        await signInPage.open();
        await signInPage.signIn(user.email, user.password);
        await dashboardPage.expectOpened(user.name);
        await dashboardPage.reload();
        await dashboardPage.expectOpened(user.name);
      });

      await test.step("Sign out and verify dashboard redirects guest to sign-in", async () => {
        await dashboardPage.header.signOut();
        await signInPage.expectNoSessionCookie();
        await dashboardPage.open();
        await signInPage.expectOpened();
      });
    },
  );

  test.describe("Invalid sign-in", () => {
    test.use({
      ignoredConsoleErrors: [/Failed to load resource.*status of 401/],
    });

    test(
      "[E2E-0006] Show error alert on invalid credentials",
      { tag: ["@e2e", "@auth", "@negative"] },
      async ({ signInPage }) => {
        await test.step("Open sign-in page and submit wrong password", async () => {
          await signInPage.open();
          await signInPage.expectInvalidCredentials(
            "nobody@dojo.test",
            "WrongPassword999!",
          );
        });
      },
    );
  });

  test.describe("Student role isolation", () => {
    test.use({ userToLogin: studentUser });

    test(
      "[E2E-0007] Student cannot see admin panel and gets 403 on admin API mutations",
      { tag: ["@e2e", "@roles", "@security"] },
      async ({ dashboardPage, adminCoursesPage, browserApi }) => {
        await test.step("Verify admin link is hidden on student dashboard", async () => {
          await dashboardPage.open();
          await dashboardPage.expectOpened(studentUser.name);
          await dashboardPage.header.expectAdminLinkHidden();
        });

        await test.step("Verify /admin/courses redirects student to dashboard", async () => {
          await adminCoursesPage.open();
          await dashboardPage.expectOpened(studentUser.name);
        });

        await test.step("Verify POST /api/courses returns 403 for student", async () => {
          await browserApi.expectCreateCourseForbidden("Forbidden Course");
        });
      },
    );
  });
});
