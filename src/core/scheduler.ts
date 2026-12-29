import { request } from "./requester.js";
import { logger } from "../utils/logger.js";
import type {
  SleepNotAllowedMonitor,
  SleepNotAllowedOptions,
} from "../types/index.js";

const maxTimerDelay = 2_147_483_647;
type ResolvedOptions = Required<SleepNotAllowedOptions>;

function validateOptions(options: SleepNotAllowedOptions): void {
  if (typeof options !== "object" || options === null) {
    throw new TypeError("options must be an object");
  }

  const { url, interval, timeout = 10000, retries = 0 } = options;

  if (typeof url !== "string" || url.trim() === "") {
    throw new TypeError("url must be a non-empty absolute HTTP or HTTPS URL");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new TypeError("url must be a valid absolute HTTP or HTTPS URL");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new TypeError("url must use the HTTP or HTTPS protocol");
  }

  for (const [name, value] of [
    ["interval", interval],
    ["timeout", timeout],
  ] as const) {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > maxTimerDelay
    ) {
      throw new RangeError(
        `${name} must be a positive number no greater than ${maxTimerDelay}`
      );
    }
  }

  if (!Number.isSafeInteger(retries) || retries < 0) {
    throw new RangeError("retries must be a non-negative safe integer");
  }
}

class Scheduler implements SleepNotAllowedMonitor {
  private running = false;
  private timer: NodeJS.Timeout | undefined;
  private inFlight: Promise<void> | undefined;
  private requestController: AbortController | undefined;
  private runImmediatelyAfterFlight = false;

  constructor(private readonly options: ResolvedOptions) {}

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    logger.start(
      this.options.url,
      this.options.interval,
      this.options.timeout,
      this.options.retries
    );

    if (this.inFlight) {
      this.runImmediatelyAfterFlight = true;
    } else {
      void this.execute().catch(() => undefined);
    }
  }

  stop(): void {
    this.running = false;
    this.runImmediatelyAfterFlight = false;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }

    this.requestController?.abort(new Error("Health check stopped"));
  }

  runNow(): Promise<void> {
    return this.execute();
  }

  private execute(): Promise<void> {
    if (this.inFlight) {
      return this.inFlight;
    }

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }

    const controller = new AbortController();
    this.requestController = controller;
    const execution = this.check(controller.signal);
    this.inFlight = execution;

    void execution.then(
      () => this.complete(execution),
      () => this.complete(execution)
    );

    return execution;
  }

  private async check(signal: AbortSignal): Promise<void> {
    const { url, timeout, retries } = this.options;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        await request(url, timeout, signal);

        logger.success(url);
        return;
      } catch (error) {
        if (signal.aborted) {
          throw error;
        }

        if (attempt === retries) {
          logger.error(url, error);
          throw error;
        }
      }
    }
  }

  private complete(execution: Promise<void>): void {
    if (this.inFlight !== execution) {
      return;
    }

    this.inFlight = undefined;
    this.requestController = undefined;

    if (this.running) {
      if (this.runImmediatelyAfterFlight) {
        this.runImmediatelyAfterFlight = false;
        void this.execute().catch(() => undefined);
        return;
      }

      this.timer = setTimeout(() => {
        this.timer = undefined;
        void this.execute().catch(() => undefined);
      }, this.options.interval);
    }
  }
}

export function createScheduler(
  options: SleepNotAllowedOptions
): SleepNotAllowedMonitor {
  validateOptions(options);
  const scheduler = new Scheduler({
    url: options.url,
    interval: options.interval,
    timeout: options.timeout ?? 10000,
    retries: options.retries ?? 0,
  });
  scheduler.start();
  return scheduler;
}
