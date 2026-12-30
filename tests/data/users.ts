import { env } from "@config";
import { nextCounter, uniqueSuffix } from "@utils";

export type UserCredentials = {
  name: string;
  email: string;
  password: string;
};

export type InvalidRegistrationCase = {
  id: string;
  title: string;
  name: string;
  email: string;
  password: string;
  expectedError: string;
};

export const adminUser: UserCredentials = {
  name: "Адміністратор",
  email: env.SEED_ADMIN_EMAIL,
  password: env.SEED_ADMIN_PASSWORD,
};

export const studentUser: UserCredentials = {
  name: "Студент",
  email: env.SEED_STUDENT_EMAIL,
  password: env.SEED_STUDENT_PASSWORD,
};

export function createUniqueUser(prefix = "student"): UserCredentials {
  const index = nextCounter();
  const uid = uniqueSuffix();
  return {
    name: `Тест ${prefix} ${index}`,
    email: `${prefix}.${uid}@dojo.test`,
    password: "Password-2026!",
  };
}
