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

export type QuizData = {
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  wrongOption: string;
  correctOption: string;
};

export type CodeData = {
  title: string;
  prompt: string;
  starter: string;
  tests: { input: unknown[]; expected: unknown }[];
  wrongSolution: string;
  syntaxErrorSolution: string;
  infiniteLoopSolution: string;
  correctSolution: string;
};

export type FilePayload = {
  name: string;
  mimeType: string;
  content: string;
};

export const adminUser: UserCredentials = {
  name: "Адміністратор",
  email: process.env.SEED_ADMIN_EMAIL || "admin@dojo.test",
  password: process.env.SEED_ADMIN_PASSWORD || "Admin-demo-2026!",
};

export const studentUser: UserCredentials = {
  name: "Студент",
  email: process.env.SEED_STUDENT_EMAIL || "student@dojo.test",
  password: process.env.SEED_STUDENT_PASSWORD || "Student-demo-2026!",
};

export const demoCourse = {
  title: "Перші кроки в автоматизації",
  category: "Автоматизація",
};

let counter = 0;

export function createUniqueUser(prefix = "student"): UserCredentials {
  counter += 1;
  const uid = `${Date.now()}-${counter}-${Math.floor(Math.random() * 1000)}`;
  return {
    name: `Тест ${prefix} ${counter}`,
    email: `${prefix}.${uid}@dojo.test`,
    password: "Password-2026!",
  };
}

export function createCourseTitle(prefix = "E2E Course"): string {
  counter += 1;
  return `${prefix} ${Date.now()}-${counter}`;
}

export const invalidRegistrationCases: InvalidRegistrationCase[] = [
  {
    id: "E2E-0003",
    title: "Reject registration with invalid email format",
    name: "Некоректний Email",
    email: "invalid-email@localhost",
    password: "ValidPassword123!",
    expectedError: "Вкажіть коректний email",
  },
  {
    id: "E2E-0004",
    title: "Reject registration with password shorter than 8 characters",
    name: "Короткий Пароль",
    email: "short.pass@dojo.test",
    password: "short",
    expectedError: "Пароль — щонайменше 8 символів",
  },
];

export const sampleQuiz: QuizData = {
  title: "Що перевіряє assert?",
  prompt: "Оберіть правильне твердження.",
  options: [
    "Відповідність результату очікуванню",
    "Швидкість компіляції",
    "Колір редактора",
  ],
  correctIndex: 0,
  wrongOption: "Швидкість компіляції",
  correctOption: "Відповідність результату очікуванню",
};

export const sampleCode: CodeData = {
  title: "Сума двох чисел",
  prompt: "Реалізуйте функцію `solve(a, b)`.",
  starter: "function solve(a, b) {\n  return 0;\n}",
  tests: [
    { input: [2, 3], expected: 5 },
    { input: [-4, 4], expected: 0 },
    { input: [10, 15], expected: 25 },
  ],
  wrongSolution: "function solve(a, b) { return a - b; }",
  syntaxErrorSolution: "function solve(a, b { return a + b; }",
  infiniteLoopSolution: "function solve() { while (true) {} }",
  correctSolution: "function solve(a, b) { return a + b; }",
};

export const fileSamples = {
  validTxt: {
    name: "lesson-handout.txt",
    mimeType: "text/plain",
    content: "Dojo LMS Lite verified attachment payload 2026",
  },
  invalidExe: {
    name: "blocked.exe",
    mimeType: "application/octet-stream",
    content: "binary",
    expectedError: "Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP",
  },
  emptyTxt: {
    name: "empty.txt",
    mimeType: "text/plain",
    content: "",
    expectedError: "Файл має бути від 1 байта до 5 MB",
  },
};
