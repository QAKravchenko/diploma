import { expect, test as base } from "@playwright/test";
import { env } from "@config";

type ConsoleFixtures = {
  failOnConsoleErrors: boolean;
  ignoredConsoleErrors: RegExp[];
  consoleErrors: void;
};

export const test = base.extend<ConsoleFixtures>({
  failOnConsoleErrors: [env.FAIL_ON_CONSOLE_ERRORS, { option: true }],
  ignoredConsoleErrors: [[], { option: true }],

  consoleErrors: [
    async (
      { page, failOnConsoleErrors, ignoredConsoleErrors },
      use,
      testInfo,
    ) => {
      const errors: string[] = [];

      const onConsole = (msg: { type(): string; text(): string }) => {
        if (msg.type() === "error") {
          errors.push(`[console.error] ${msg.text()}`);
        }
      };
      const onPageError = (err: Error) => {
        errors.push(`[pageerror] ${err.message}`);
      };

      page.on("console", onConsole);
      page.on("pageerror", onPageError);

      await use();

      page.off("console", onConsole);
      page.off("pageerror", onPageError);

      const unignored = errors.filter(
        (entry) => !ignoredConsoleErrors.some((pattern) => pattern.test(entry)),
      );

      if (errors.length > 0) {
        await testInfo.attach("browser-console-errors", {
          body: errors.join("\n"),
          contentType: "text/plain",
        });
      }

      if (failOnConsoleErrors) {
        expect(
          unignored,
          `Unexpected console errors:\n${unignored.join("\n")}`,
        ).toEqual([]);
      }
    },
    { auto: true },
  ],
});
