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
