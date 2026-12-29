export interface SleepNotAllowedOptions {
  url: string;
  interval: number;
  timeout?: number;
  retries?: number;
}

export interface SleepNotAllowedMonitor {
  readonly isRunning: boolean;
  start(): void;
  stop(): void;
  runNow(): Promise<void>;
}
