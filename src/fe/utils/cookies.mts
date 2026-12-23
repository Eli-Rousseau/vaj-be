
export interface CookieAttributes {
  /**
   * Number of days until expiration, or an absolute expiration date.
   */
  expires?: number | Date;

  /**
   * Cookie path.
   */
  path?: string;

  /**
   * Cookie domain.
   */
  domain?: string;

  /**
   * Restrict cookie transmission to HTTPS.
   */
  secure?: boolean;

  /**
   * Controls cross-site cookie behavior.
   */
  sameSite?: 'strict' | 'lax' | 'none';

  /**
   * Prevent JavaScript access to the cookie.
   * Note: HttpOnly cannot be set through document.cookie.
   */
  httpOnly?: boolean;

  /**
   * Controls cookie partitioning.
   */
  partitioned?: boolean;
  [key: string]: unknown;
}

export interface CookieConverter {
  write: (value: unknown, name: string) => string;
  read: (value: string, name: string) => unknown;
}

export class Cookies {
  private static readonly defaultAttributes: CookieAttributes = {
    path: '/',
    sameSite: 'lax',
  };

  private static readonly converter: CookieConverter = {
    write: (value) => encodeURIComponent(
      typeof value === 'string' ? value : JSON.stringify(value)
    ),
    read: (value) => {
      const decoded = decodeURIComponent(value);

      try {
        return JSON.parse(decoded);
      } catch {
        return decoded;
      }
    },
  };


  static set(
    name: string,
    value: unknown,
    attributes: CookieAttributes = {},
  ): void {
    if (typeof document === 'undefined') return;

    if (!name) {
      throw new TypeError('Cookie name cannot be empty.');
    }

    const options: CookieAttributes = {
      ...this.defaultAttributes,
      ...attributes,
    };

    let cookie = `${encodeURIComponent(name)}=${this.converter.write(value, name)}`;

    for (const [key, attributeValue] of Object.entries(options)) {
      if (
        attributeValue === undefined ||
        attributeValue === null ||
        attributeValue === false
      ) {
        continue;
      }

      if (key === 'expires') {
        const expires =
          typeof attributeValue === 'number'
            ? new Date(Date.now() + attributeValue * 864e5)
            : attributeValue;

        if (!(expires instanceof Date) || Number.isNaN(expires.getTime())) {
          throw new TypeError('Invalid cookie expiration date.');
        }

        cookie += `; expires=${expires.toUTCString()}`;
        continue;
      }

      if (attributeValue === true) {
        cookie += `; ${key}`;
        continue;
      }

      cookie += `; ${key}=${String(attributeValue).split(';')[0]}`;
    }

    document.cookie = cookie;
  }

  static get(name: string): unknown;
  static get(): Record<string, string>;
  static get(name?: string): unknown {
    if (typeof document === 'undefined') return undefined;

    const cookies = document.cookie
      ? document.cookie.split(/;\s*/)
      : [];

    const jar: Record<string, string> = {};

    for (const cookie of cookies) {
      const separatorIndex = cookie.indexOf('=');

      if (separatorIndex === -1) continue;

      const rawName = cookie.slice(0, separatorIndex);
      const rawValue = cookie.slice(separatorIndex + 1);

      try {
        const cookieName = decodeURIComponent(rawName);

        if (!(cookieName in jar)) {
          jar[cookieName] = this.converter.read(
            rawValue,
            cookieName,
          ) as string;
        }
      } catch {
        // Ignore malformed cookies.
      }
    }

    return name === undefined ? jar : jar[name];
  }

  static getAll(): Record<string, string> {
    return this.get() as Record<string, string>;
  }

  static has(name: string): boolean {
    return this.get(name) !== undefined;
  }

  static remove(
    name: string,
    attributes: CookieAttributes = {},
  ): void {
    this.set(name, '', {
      ...attributes,
      expires: new Date(0),
    });
  }
}