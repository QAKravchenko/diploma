import { test as base } from "@playwright/test";
import { LmsApiClient } from "@api";
import { env } from "@config";
import { adminUser, studentUser } from "@data";
import { ensureAuthState } from "@utils";

type ApiFixtures = {
  guestApi: LmsApiClient;
  browserApi: LmsApiClient;
  adminApi: LmsApiClient;
  studentApi: LmsApiClient;
  courseCleanup: (courseId: string) => void;
};

export const test = base.extend<ApiFixtures>({
  guestApi: async ({ playwright, baseURL }, use) => {
    const origin = baseURL || env.BASE_URL;
    const ctx = await playwright.request.newContext({ baseURL: origin });
    try {
      await use(new LmsApiClient(ctx, origin));
    } finally {
      await ctx.dispose();
    }
  },

  browserApi: async ({ context, baseURL }, use) => {
    const origin = baseURL || env.BASE_URL;
    await use(new LmsApiClient(context.request, origin));
  },

  adminApi: async ({ playwright, baseURL }, use) => {
    const origin = baseURL || env.BASE_URL;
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
    const origin = baseURL || env.BASE_URL;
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
