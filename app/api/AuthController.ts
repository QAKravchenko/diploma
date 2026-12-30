import { expect, type APIRequestContext } from "@playwright/test";
import type { UserCredentials } from "@data";

export class AuthController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

  async signIn(email: string, password: string): Promise<void> {
    const res = await this.request.post("/api/auth/sign-in", {
      headers: this.headers,
      data: { email, password },
    });
    expect(res.status(), `API sign-in failed for ${email}`).toBe(200);
  }

  async signUp(user: UserCredentials): Promise<void> {
    const res = await this.request.post("/api/auth/sign-up", {
      headers: this.headers,
      data: { name: user.name, email: user.email, password: user.password },
    });
    expect(res.status(), `API sign-up failed for ${user.email}`).toBe(201);
  }

  async isSessionActive(): Promise<boolean> {
    const res = await this.request.get("/dashboard", { maxRedirects: 0 });
    return res.status() === 200;
  }
}
