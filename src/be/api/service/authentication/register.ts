import {
  AuthenticationError,
  BadRequestError,
  DatabaseError,
} from "@/core/errors";
import {
  ShopUser,
  ShopRefreshToken,
} from "@/be/database/classes/transformer-classes";
import { isValidEmail } from "@/core/validate";
import * as gql from "@/be/api/service/authentication/gql";
import { shopUserTokenManager } from "@/be/utils/tokens";
import { TokenManager } from "@/core/tokens";

///////////
// TYPES //
///////////
type RegisterEvent = {
  user: unknown;
};

type RegisterResult = {
  accessToken: string;
  refreshToken: ShopRefreshToken;
};


/////////////
// HELPERS //
/////////////
async function isEmailAlreadyAssigned(email: string) {
  let users;
  try {
    users = await gql.findUsersByEmail(email);
  } catch (error) {
    throw new DatabaseError(`FIND_USERS_FAILED:${error}`);
  }

  return users.length > 0;
}

//////////
// MAIN //
//////////
export async function register(
  event: RegisterEvent,
): Promise<RegisterResult> {
  const { user: rawUser } = event;

  let user: ShopUser;
  try {
    user = ShopUser.fromPlain(rawUser);
  } catch (error) {
    throw new TypeError(`UNABLE_TO_TRANSFORM_USER_TYPE:${error}`);
  }

  if (!user.email || !isValidEmail(user.email))
    throw new BadRequestError(`INVALID_EMAIL:${user.email}`);

  if (!user.password)
    throw new BadRequestError(`INVALID_PASSWORD:${user.password}`);

  if (await isEmailAlreadyAssigned(user.email))
    throw new AuthenticationError("EMAIL_ALREADY_IN_USE");

  user.systemRole = "USER";
  user.systemAuthentication = "INTERNAL";

  try {
    user = await gql.createUser(user);
  } catch (error) {
    throw new DatabaseError(`CREATE_USER_FAILED:${error}`);
  }

  const expiration = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // One week
  let refreshToken = ShopRefreshToken.fromPlain({
    user: user.reference,
    tokenHash: TokenManager.generateGenericToken(),
    expiresAt: expiration,
  });

  try {
    refreshToken = await gql.createRefreshToken(refreshToken);
  } catch (error) {
    throw new DatabaseError(`CREATE_REFRESH_TOKEN_FAILED:${error}`);
  }

  const accessToken = shopUserTokenManager.generateJWTToken(user);

  return {
    accessToken,
    refreshToken,
  };
}
