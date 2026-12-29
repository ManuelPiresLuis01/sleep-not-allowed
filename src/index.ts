import { createScheduler } from "./core/scheduler.js";
import type {
  SleepNotAllowedMonitor,
  SleepNotAllowedOptions,
} from "./types/index.js";

export function sleepNotAllowed(
  options: SleepNotAllowedOptions
): SleepNotAllowedMonitor {
  return createScheduler(options);
}

export type { SleepNotAllowedMonitor, SleepNotAllowedOptions };
