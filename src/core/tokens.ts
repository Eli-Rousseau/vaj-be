
import crypto from "crypto";
import { AuthorizationError } from "@/core/errors";

export interface TokenPayload {
  iat: number;
  exp: number;
  [key: string]: unknown;
}

export interface TokenManagerOptions<T> {
  getSecret: () => string;
  expirationInSeconds: number;
  serialize: (value: T) => Record<string, unknown>;
  deserialize: (payload: Record<string, unknown>) => T;
}

export class TokenManager<T> {
  private secret?: string;
  private readonly getSecret: () => string;
  private readonly expirationInSeconds: number;
  private readonly serialize: TokenManagerOptions<T>["serialize"];
  private readonly deserialize: TokenManagerOptions<T>["deserialize"];

  constructor(options: TokenManagerOptions<T>) {
    this.getSecret = options.getSecret;
    this.expirationInSeconds = options.expirationInSeconds;
    this.serialize = options.serialize;
    this.deserialize = options.deserialize;
  }

  static generateUUID4(): string {
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
      (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)
    );
  }

  static generateGenericToken(): string {
    return crypto.randomBytes(64).toString("hex");
  }

  generateJWTToken(value: T): string {
    const header = {
      alg: "HS256",
      typ: "JWT",
    };

    const now = Math.floor(Date.now() / 1000);

    const payload: TokenPayload = {
      ...this.serialize(value),
      iat: now,
      exp: now + this.expirationInSeconds,
    };

    const encodedHeader = this.encode(header);
    const encodedPayload = this.encode(payload);

    const signature = this.sign(
      `${encodedHeader}.${encodedPayload}`,
    );

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  decodeJWTToken(token: string): T {
    const payload = this.verify(token);

    return this.deserialize(payload);
  }

  static decodeJWTPayload(token: string): Record<string, unknown> | undefined {
    if (!token) return undefined;

    const parts = token.split(".");

    if (parts.length !== 3) {
      throw new AuthorizationError("INVALID_ACCESS_TOKEN");
    }

    try {
      const base64 = parts[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const padded = base64.padEnd(
        Math.ceil(base64.length / 4) * 4,
        '=',
      );

      return JSON.parse(
        decodeURIComponent(
          Array.from(atob(padded))
            .map((char) =>
              `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`,
            )
            .join(''),
        ),
      );
    } catch {
      throw new AuthorizationError("INVALID_ACCESS_TOKEN");
    }
  }

  static isJWTTokenExpired(token: string): boolean {
    const payload = this.decodeJWTPayload(token);

    if (!payload) return true;

    return typeof payload.exp !== "number" ||
      Math.floor(Date.now() / 1000) >= payload.exp;
  }

  private verify(token: string): Record<string, unknown> {
    const parts = token.split(".");

    if (parts.length !== 3) {
      throw new AuthorizationError("INVALID_ACCESS_TOKEN");
    }

    const [encodedHeader, encodedPayload, signature] = parts;

    const expectedSignature = this.sign(
      `${encodedHeader}.${encodedPayload}`,
    );

    const actual = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      throw new AuthorizationError(
        "INCORRECT_REFRESH_TOKEN_SIGNATURE",
      );
    }

    try {
      const header = JSON.parse(
        Buffer.from(encodedHeader, "base64url").toString("utf-8"),
      );

      if (header.alg !== "HS256" || header.typ !== "JWT") {
        throw new Error("Invalid JWT header");
      }

      const payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf-8"),
      );

      if (
        typeof payload.exp !== "number" ||
        Math.floor(Date.now() / 1000) >= payload.exp
      ) {
        throw new AuthorizationError("TOKEN_EXPIRED");
      }

      return payload;
    } catch (error) {
      if (error instanceof AuthorizationError) throw error;

      throw new AuthorizationError("INVALID_ACCESS_TOKEN");
    }
  }

  private sign(value: string): string {
    if (!this.secret) 
      this.secret = this.getSecret();

    return crypto
      .createHmac("sha256", this.secret)
      .update(value)
      .digest("base64url");
  }

  private encode(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }
}
