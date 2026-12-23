
import { ShopUser } from "@/be/database/classes/transformer-classes";
import { TokenManager } from "@/core/tokens";

export const shopUserTokenManager = new TokenManager<ShopUser>({
  getSecret: () => process.env.JWT_SECRET!,
  expirationInSeconds: 60 * 60 * 24,

  serialize: (user) => ({
    reference: user.reference,
    sequentialId: user.sequentialId,
    email: user.email,
    systemRole: user.systemRole,
    systemAuthentication: user.systemAuthentication,
  }),

  deserialize: (payload) =>
    ShopUser.fromPlain({
      reference: payload.reference,
      sequentialId: payload.sequentialId,
      email: payload.email,
      systemRole: payload.systemRole,
      systemAuthentication: payload.systemAuthentication,
    }),
});
