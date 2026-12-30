import type { InvalidRegistrationCase } from "@data";
import { SIGN_UP_TEXTS } from "@texts";

export const invalidRegistrationCases: InvalidRegistrationCase[] = [
  {
    id: "E2E-0003",
    title: "Reject registration with invalid email format",
    name: "Некоректний Email",
    email: "invalid-email@localhost",
    password: "ValidPassword123!",
    expectedError: SIGN_UP_TEXTS.invalidEmailError,
  },
  {
    id: "E2E-0004",
    title: "Reject registration with password shorter than 8 characters",
    name: "Короткий Пароль",
    email: "short.pass@dojo.test",
    password: "short",
    expectedError: SIGN_UP_TEXTS.shortPasswordError,
  },
];
