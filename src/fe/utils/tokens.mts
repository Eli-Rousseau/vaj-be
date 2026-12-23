
import { TokenManager } from "@/core/tokens.js";

export const browserTokenManager = new TokenManager({
  getSecret: () => "NOT_A_SECRET",
  expirationInSeconds: 60 * 60 * 24,
  serialize: (payload) => payload as Record<string, any>,
  deserialize: (payload) => payload,
});
