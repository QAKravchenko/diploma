import { expect, mergeTests } from "@playwright/test";
import { test as apiTest } from "./apiFixtures";
import { test as authTest } from "./authFixtures";
import { test as consoleTest } from "./consoleFixtures";
import { test as pagesTest } from "./pagesFixtures";

export const test = mergeTests(pagesTest, apiTest, authTest, consoleTest);
export { expect };
