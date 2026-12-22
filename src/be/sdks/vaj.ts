import { logger } from "@/core/logger";
import { generateJWTToken } from "@/core/jwt";
import { PostgresClient } from "@/be/sdks/postgres";
import {
  ShopRefreshToken,
  ShopUser,
} from "@/be/database/classes/transformer-classes";
import { generateGenericToken } from "@/core/jwt";
import { AbstractVAJAuth, AbstractVAJClient } from "@/core/sdks/vaj";

const LOGGER = logger.get();

let apiUserVAJAuth: VAJAuth | null = null;
let apiUserVAJClient: VAJClient | null = null;

class VAJAuth extends AbstractVAJAuth {

  protected getVariable(key: string): string {
      const variable = process.env[key];
      if (!variable) throw Error(`Missing required variable: ${key}`);
      return variable;
  }

  static async withAPIUser() {
    if (!apiUserVAJAuth) {
      const userName = process.env.VAJ_API_USER_1_NAME;
      const userEmail = process.env.VAJ_API_USER_1_EMAIL;
      const userPassword = process.env.VAJ_API_USER_1_PASSWORD;
      const jwtSecret = process.env.JWT_SECRET;

      if (!userName || !userEmail || !userPassword || !jwtSecret) {
        Error(
          "Missing required environment variables: VAJ_API_USER_1_NAME, VAJ_API_USER_1_EMAIL, VAJ_API_USER_1_PASSWORD, or JWT_SECRET.",
        );
      }

      const postgresClient = PostgresClient.getClientByPoolKey("default");

      let user: ShopUser;
      const foundUser = (
        await postgresClient.query(
          `
          SELECT 
                        reference, 
                        "sequentialId",
                        name,
                        email,
                        password,
                        "systemAuthentication",
                        "systemRole" 
                    FROM shop.user
                    WHERE name = $1
                        AND email = $2
                        AND password = $3
                    ;`,
          [userName, userEmail, userPassword],
        )
      )?.rows?.[0];
      if (foundUser) {
        user = ShopUser.fromPlain(foundUser);
      } else {
        user = ShopUser.fromPlain({
          name: userName,
          email: userEmail,
          password: userPassword,
          systemAuthentication: "INTERNAL",
          systemRole: "DEVELOPER",
        });
        const { reference: userReference, sequentialId: userSequentialId } =
          (
            await postgresClient.query(
              `
              INSERT INTO shop.user 
                        (name, email, password, "systemAuthentication", "systemRole") 
                        VALUES ($1, $2, $3, $4, $5)
                        RETURNING reference, "sequentialId";`,
              [
                user.name,
                user.email,
                user.password,
                user.systemAuthentication,
                user.systemRole,
              ],
            )
          ).rows?.[0] || null;
        user.reference = userReference;
        user.sequentialId = userSequentialId;
      }

      let refreshToken;
      const foundRefreshToken = (
        await postgresClient.query(
          `
          SELECT 
                        reference,
                        "sequentialId",
                        "user",
                        "tokenHash",
                        "expiresAt"
                    FROM shop."refreshToken"
                    WHERE "user" = $1
                        AND "revokedAt" IS NULL
                        AND "replacedBy" IS NULL
                        AND "expiresAt" > CURRENT_TIMESTAMP
                    ;`,
          [user.reference],
        )
      )?.rows?.[0];

      if (foundRefreshToken) {
        refreshToken = ShopRefreshToken.fromPlain(foundRefreshToken);
      } else {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        refreshToken = ShopRefreshToken.fromPlain({
          user: user.reference,
          tokenHash: generateGenericToken(),
          expiresAt: expiresAt,
        });
        const {
          reference: refreshTokenReference,
          sequentialId: refreshTokenSequentialId,
        } = 
          // eslint-disable-next-line  no-unsafe-optional-chaining
        (
          await postgresClient.query(
            `
            INSERT INTO shop."refreshToken" 
                        ("user", "tokenHash", "expiresAt")
                        VALUES ($1, $2, $3)
                        RETURNING reference, "sequentialId"
                        ;`,
            [
              refreshToken.user,
              refreshToken.tokenHash,
              refreshToken
                .expiresAt!.toISOString()
                .replace("T", " ")
                .replace("Z", ""),
            ],
          )
        )?.rows?.[0];
        refreshToken.reference = refreshTokenReference;
        refreshToken.sequentialId = refreshTokenSequentialId;
      }

      await postgresClient.query(
        `
        UPDATE shop."refreshToken"
                SET "revokedAt" = CURRENT_TIMESTAMP, "replacedBy" = $2
                WHERE "user" = $1
                    AND reference <> $2
                    AND (
                        "revokedAt" IS NULL
                        OR "replacedBy" IS NULL
                    )
                RETURNING reference
                ;
                `,
        [refreshToken.user, refreshToken.reference],
      );
      const accessToken = generateJWTToken(user, jwtSecret!, 30 * 60);
      const tokens = {
        accessToken,
        refreshToken: `${refreshToken.reference}.${refreshToken.tokenHash}`,
      };

      apiUserVAJAuth = new VAJAuth({ 
        email: user.email!, 
        password: user.password! 
      });
      apiUserVAJAuth.tokens = tokens;

      LOGGER.info("New default user connection established.");
    }

    return apiUserVAJAuth;
  }
}

export class VAJClient extends AbstractVAJClient<VAJAuth> {

  protected getVariable(key: string): string {
      const variable = process.env[key];
      if (!variable) throw Error(`Missing required variable: ${key}`);
      return variable;
  }

  static async withAPIUserAuth() {
    if (!apiUserVAJClient) {
      const auth = await VAJAuth.withAPIUser();
      apiUserVAJClient = new VAJClient(auth);
    }
    
    return apiUserVAJClient!;
  }
}