import { nextCounter } from "@utils";

export const demoCourse = {
  title: "Перші кроки в автоматизації",
  category: "Автоматизація",
};

export function createCourseTitle(prefix = "E2E Course"): string {
  return `${prefix} ${Date.now()}-${nextCounter()}`;
}
