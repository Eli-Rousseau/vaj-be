import {
  AuthenticationError,
  BadRequestError,
  DatabaseError,
} from "@/core/errors";
import { ShopRefreshToken } from "@/be/database/classes/transformer-classes";
import * as gql from "@/be/api/service/authentication/gql";
import { shopUserTokenManager } from "@/be/utils/tokens";
import { TokenManager } from "@/core/tokens";

///////////
// TYPES //
///////////
type RefreshTokenEvent = {
  tokenReferenceAndHash: string;
};

type RefreshTokenResult = {
  accessToken: string;
  refreshToken: ShopRefreshToken;
};

//////////
// MAIN //
//////////
export async function refresh(
  event: RefreshTokenEvent,
): Promise<RefreshTokenResult> {
  const { tokenReferenceAndHash } = event;

  if (!tokenReferenceAndHash)
    throw new BadRequestError(`INVALID_REFRESH_TOKEN.`);

  const [tokenReference, tokenHash] = tokenReferenceAndHash.split(".");

  if (!tokenReference || !tokenHash)
    throw new BadRequestError(`INVALID_REFRESH_TOKEN.`);

  let refreshToken;
  try {
    refreshToken = await gql.findRefreshTokenByReference(tokenReference);
  } catch (error) {
    throw new DatabaseError(`FIND_REFRESH_TOKEN_FAILED:${error}`);
  }

  const expiration = new Date(Date.now());
  if (
    refreshToken.tokenHash !== tokenHash ||
    refreshToken.revokedAt !== null ||
    refreshToken.replacedBy !== null ||
    refreshToken.expiresAt! < expiration
  ) {
    const refreshTokensToRevoke =
      refreshToken.userByReference?.nonRevokedRefreshTokens;

    if (refreshTokensToRevoke) {
      const lastRefreshToken = refreshTokensToRevoke.sort((token1, token2) => {
        return token1.expiresAt! > token2.expiresAt! ? 1 : -1;
      })[0];
      refreshTokensToRevoke.forEach((token) => {
        token.revokedAt = expiration;
        token.replacedBy = lastRefreshToken.reference!;
      });

      try {
        await gql.revokeRefreshTokens(refreshTokensToRevoke);
      } catch (error) {
        throw new DatabaseError(`REVOKE_REFRESH_TOKENS_FAILED:${error}`);
      }
    }

    throw new AuthenticationError(`INCORRECT_REFRESH_TOKEN`);
  }

  const user = refreshToken.userByReference!;

  const newExpiration = new Date(expiration);
  newExpiration.setDate(newExpiration.getDate() + 7); // 7 days
  let newRefreshToken = ShopRefreshToken.fromPlain({
    user: user.reference,
    tokenHash: TokenManager.generateGenericToken(),
    expiresAt: newExpiration,
  });

  try {
    newRefreshToken = await gql.createRefreshToken(newRefreshToken);
  } catch (error) {
    throw new DatabaseError(`CREATE_REFRESH_TOKEN_FAILED:${error}`);
  }

  const refreshTokensToRevoke = user.nonRevokedRefreshTokens;

  if (refreshTokensToRevoke && refreshTokensToRevoke.length > 0) {
    refreshTokensToRevoke.forEach((token) => {
      token.revokedAt = expiration;
      token.replacedBy = newRefreshToken.reference;
    });

    try {
      await gql.revokeRefreshTokens(refreshTokensToRevoke);
    } catch (error) {
      throw new DatabaseError(`REVOKE_REFRESH_TOKENS_FAILED:${error}`);
    }
  }

  const accessToken = shopUserTokenManager.generateJWTToken(user);

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}
