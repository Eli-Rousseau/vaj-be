import { logger } from "@/core/logger";
import { TokenManager } from "@/core/tokens";
import {
  ShopFile
} from "@/be/database/classes/transformer-classes";
import { HTTPError } from "@/core/errors";

const LOGGER = logger.get();

type VAJAuthConfig = {
  email: string;
  password: string;
}

type Tokens = {
  accessToken: string;
  refreshToken: string;
};

type VAJCredentials = {
  email: string;
  password: string;
}

type UploadFileArgs = {
  file: File | Blob | Buffer;
  fileName?: string,
  contentType?: string
}

type DeleteFileArgs = {
  sequentialId: number
}

export abstract class AbstractVAJAuth {
  protected readonly email: string;
  protected readonly password: string;
  protected tokens: Tokens | null = null;
  protected readonly applicationUrl: string;

  protected abstract getVariable(key: string): string;

  constructor(config: VAJAuthConfig) {
    const { email, password } = config;
    this.email = email;
    this.password = password;
    this.applicationUrl = this.getVariable("VAJ_APPLICATION_URL");;
  }

  protected async post<TRequest, TResponse>(
    endpoint: string,
    body: TRequest,
  ): Promise<TResponse | null> {
    const url = `${this.applicationUrl}${endpoint}`;
    const request = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    };

    LOGGER.request({url, request});
    const response = await fetch(url, request);
    LOGGER.response({response});

    if (!response.ok) {
      throw new HTTPError(response.status, response.statusText);
    }

    return (await response.json()) as TResponse;
  }

  async register(): Promise<Tokens | null> {
    try {
      const tokens = await this.post<{ user: VAJCredentials }, Tokens>(
        "/api/v1/authentication/register",
        {
          user: { email: this.email, password: this.password },
        },
      );

      this.tokens = tokens;
      return tokens;
    } catch (HTTPError) {
      return null;
    }
  }

  protected async login(): Promise<Tokens | null> {
    try {
      const tokens = await this.post<{ user: VAJCredentials }, Tokens>(
        "/api/v1/authentication/login",
        {
          user: { email: this.email, password: this.password },
        },
      );

      this.tokens = tokens;
      return tokens;
    } catch (HTTPError) {
      return null;
    }
    
  }

  protected async refresh(): Promise<Tokens | null> {
    if (!this.tokens?.refreshToken) {
      LOGGER.warn("Missing refresh token.");
      return null;
    }

    try {
      const tokens = await this.post<{ refreshToken: string }, Tokens>(
        "/api/v1/authentication/refresh-token",
        {
          refreshToken: this.tokens.refreshToken,
        },
      );

      this.tokens = tokens;
      return tokens;
    } catch (HTTPError) {
      return null;
    } 
  }

  protected async accessTokenIsValid(): Promise<boolean> {
    const accessToken = this.tokens?.accessToken;

    if (!accessToken) return false;

    try {
      return ! TokenManager.isJWTTokenExpired(accessToken);
    } catch {
      return false;
    }
  }

  async connect(): Promise<Tokens | null> {
    const accessToken = this.tokens?.accessToken;

    if (!accessToken) return await this.login();

    try {
      if (await this.accessTokenIsValid()) return this.tokens;
      else return await this.refresh();
    } catch {
      return await this.login();
    }
  }
}

export abstract class AbstractVAJClient<T extends AbstractVAJAuth> {
  auth: T;
  protected readonly applicationUrl: string;

  protected abstract getVariable(key: string): string;

  constructor(auth: T) {
    this.auth = auth;
    this.applicationUrl = this.getVariable("VAJ_APPLICATION_URL");
  }

  async updateSchema() {
    const endpoint = "api/v1/graphql/update-schema";
    const headers = {
      "Authorization": (await this.auth.connect())!.accessToken
    }
    
    const url = `${this.applicationUrl}/${endpoint}`;
    const request = {
      method: "POST",
      headers
    };

    LOGGER.request({url, request});
    const response = await fetch(url, request);
    LOGGER.response({response});

    if (!response.ok) {
      throw new HTTPError(response.status, response.statusText);
    }

    return;
  }

  async uploadFile(args: UploadFileArgs): Promise<ShopFile> {
    const { file, fileName, contentType } = args;

    const formData = new FormData();

    if (Buffer.isBuffer(file)) {
      // Backend / Node.js caller
      const blob = new Blob([file as unknown as ArrayBuffer], {
        type: contentType ?? "application/octet-stream",
      });

      formData.append(
        "file",
        blob,
        fileName,
      );
    } else {
      // Browser File/Blob
      formData.append(
        "file",
        file,
        file instanceof File ? file.name : fileName,
      );
    }

    const endpoint = "api/v1/file";
    const headers = {
      Authorization: (await this.auth.connect())!.accessToken,
    };

    const url = `${this.applicationUrl}/${endpoint}`;

    const request = {
      method: "POST",
      headers,
      body: formData,
    };

    LOGGER.request({ url, request });
    const response = await fetch(url, request);
    LOGGER.response({ response });

    if (!response.ok) {
      throw new HTTPError(response.status, response.statusText);
    }

    return await response.json() as ShopFile;
  }

  async deleteFile(args: DeleteFileArgs) {
    const { sequentialId } = args;

    const endpoint = `api/v1/file/${sequentialId}`;
    const headers = {
      Authorization: (await this.auth.connect())!.accessToken,
    };

    const url = `${this.applicationUrl}/${endpoint}`;
    const request = {
      method: "DELETE",
      headers
    };

    LOGGER.request({url, request});
    const response = await fetch(url, request);
    LOGGER.response({response});

    if (!response.ok) {
      throw new HTTPError(response.status, response.statusText);
    }

    return;
  }
}