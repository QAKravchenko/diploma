import { ADMIN_COURSE_TEXTS } from "@texts";

export type FilePayload = {
  name: string;
  mimeType: string;
  content: string;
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
    expectedError: ADMIN_COURSE_TEXTS.invalidFileExtensionError,
  },
  emptyTxt: {
    name: "empty.txt",
    mimeType: "text/plain",
    content: "",
    expectedError: ADMIN_COURSE_TEXTS.invalidFileSizeError,
  },
};
