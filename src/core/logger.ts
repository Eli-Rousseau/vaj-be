export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFormat = "JSON" | "SIMPLE" | "CLI";

export type LoggerOptions = {
  getContextLogger?: () => any;
}

export type GetLoggerOptions = {
  inputs?: Record<string, unknown>;
  replace?: boolean;
};

export type LoggerRequestOptions = {
  url: string;
  request: Request | RequestInit;
  keepBody?: boolean;
};

export type LoggerResponseOptions = {
  response: Response;
  keepBody?: boolean;
};

export interface BaseLogger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;

  request(options: LoggerRequestOptions): void;
  response(options: LoggerResponseOptions): Promise<void>;

  child(inputs: Record<string, unknown>): BaseLogger;
}

type LoggerConfig = {
  level: LogLevel;
  format: LogFormat;
};

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const DEFAULT_CONFIG: LoggerConfig = {
  level: "info",
  format: "CLI",
};

const MASKED_HEADERS = [
  "authorization",
  "cookie",
  "set-cookie",
];

class LoggerInstance implements BaseLogger {
  constructor(
    private readonly config: LoggerConfig,
    private readonly inputs: Record<string, unknown> = {},
  ) {}

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.config.level];
  }

  private format(
    level: LogLevel,
    message: string,
    args: unknown[],
  ): unknown[] {
    const timestamp = new Date().toISOString();

    const metadata = {
      timestamp,
      level: level.toUpperCase(),
      message,
      ...this.inputs,
    };

    switch (this.config.format) {
      case "JSON":
        return [
          JSON.stringify({
            ...metadata,
            ...(args.length ? { args } : {}),
          }),
        ];

      case "SIMPLE":
        return [
          `[${timestamp}] ${level.toUpperCase()}: ${message}`,
          ...args,
        ];

      case "CLI":
      default:
        return [
          `[${timestamp}]`,
          `[${level.toUpperCase()}]`,
          message,
          ...Object.keys(this.inputs).length
            ? [this.inputs]
            : [],
          ...args,
        ];
    }
  }

  private log(
    level: LogLevel,
    message: string,
    ...args: unknown[]
  ): void {
    if (!this.shouldLog(level)) return;

    const output = this.format(level, message, args);

    switch (level) {
      case "debug":
        console.debug(...output);
        break;

      case "info":
        console.info(...output);
        break;

      case "warn":
        console.warn(...output);
        break;

      case "error":
        console.error(...output);
        break;
    }
  }

  debug(message: string, ...args: unknown[]): void {
    this.log("debug", message, ...args);
  }

  info(message: string, ...args: unknown[]): void {
    this.log("info", message, ...args);
  }

  warn(message: string, ...args: unknown[]): void {
    this.log("warn", message, ...args);
  }

  error(message: string, ...args: unknown[]): void {
    this.log("error", message, ...args);
  }

  child(inputs: Record<string, unknown>): BaseLogger {
    return new LoggerInstance(this.config, {
      ...this.inputs,
      ...inputs,
    });
  }

  private formatHeaders(
    headers?: HeadersInit,
  ): Record<string, string> {
    if (!headers) return {};

    const result: Record<string, string> = {};

    new Headers(headers).forEach((value, key) => {
      result[key] = MASKED_HEADERS.includes(key.toLowerCase())
        ? "***MASKED***"
        : value;
    });

    return result;
  }

  request(options: LoggerRequestOptions): void {
    const { request, url, keepBody } = options;

    const metadata = {
      method: request.method ?? "GET",
      url,
      headers: this.formatHeaders(request.headers),
      body:
        keepBody && typeof request.body === "string"
          ? request.body
          : undefined,
    };

    this.info("HTTP REQUEST", metadata);
  }

  async response(options: LoggerResponseOptions): Promise<void> {
    const { response, keepBody } = options;

    let body: string | undefined;

    if (keepBody) {
      try {
        body = await response.clone().text();
      } catch {
        body = "[Unable to read response body]";
      }
    }

    const metadata = {
      status: response.status,
      statusText: response.statusText,
      url: response.url,
      headers: this.formatHeaders(response.headers),
      body,
    };

    if (response.ok) {
      this.info("HTTP RESPONSE", metadata);
    } else {
      this.warn("HTTP RESPONSE", metadata);
    }
  }
}

export class Logger {
  private config: LoggerConfig;
  private baseLogger: BaseLogger;
  private getContextLogger?: () => any;

  constructor(options?: LoggerOptions) {
    this.config = this.getConfig();
    this.baseLogger = new LoggerInstance(this.config);
    this.getContextLogger = options?.getContextLogger;
  }

  private getConfig(): LoggerConfig {
    const env =
      (globalThis as typeof globalThis & {
        process?: {
          env?: Record<string, string | undefined>;
        };
      }).process?.env;

    const level = env?.LOG_LEVEL?.toLowerCase();
    const format = env?.LOG_FORMAT?.toUpperCase();

    return {
      level:
        level && level in LOG_LEVELS
          ? level as LogLevel
          : DEFAULT_CONFIG.level,

      format:
        format === "JSON" || format === "SIMPLE" || format === "CLI"
          ? format
          : DEFAULT_CONFIG.format,
    };
  }

  get(options?: GetLoggerOptions): BaseLogger {
    let localLogger = this.baseLogger;

    const contextLogger = this?.getContextLogger 
      ? this.getContextLogger() : null;

    if (contextLogger) {
      localLogger = contextLogger as BaseLogger;
    }

    if (options?.replace) {
      this.config = this.getConfig();
      this.baseLogger = new LoggerInstance(this.config);
      localLogger = this.baseLogger;
    }

    if (options?.inputs) {
      localLogger = localLogger.child(options.inputs);
    }

    return localLogger;
  }
}

export const logger = new Logger();
