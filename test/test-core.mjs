import assert from "node:assert/strict";
import test from "node:test";
import { request } from "../dist/core/requester.js";
import { createScheduler } from "../dist/core/scheduler.js";

const originalFetch = globalThis.fetch;

function setFetch(mockFetch) {
  globalThis.fetch = mockFetch;
}

function restoreFetch() {
  globalThis.fetch = originalFetch;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate, timeout = 500) {
  const deadline = Date.now() + timeout;
  while (!predicate() && Date.now() < deadline) {
    await wait(5);
  }
  assert.equal(predicate(), true);
}

test("request resolves for a successful response", async () => {
  let receivedRequest;

  setFetch(async (url, options) => {
    receivedRequest = { url, options };
    return new Response(null, { status: 204 });
  });

  try {
    await request("https://example.com/health", 100);
  } finally {
    restoreFetch();
  }

  assert.equal(receivedRequest.url, "https://example.com/health");
  assert.equal(receivedRequest.options.method, "GET");
});

test("request rejects when the response status is not successful", async () => {
  setFetch(async () => new Response(null, { status: 503 }));

  try {
    await assert.rejects(request("https://example.com/health", 100), {
      message: "Health check failed with status 503",
    });
  } finally {
    restoreFetch();
  }
});

test("request aborts when it exceeds the timeout", async () => {
  setFetch(
    (_url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      })
  );

  try {
    await assert.rejects(request("https://example.com/health", 10));
  } finally {
    restoreFetch();
  }
});

test("createScheduler retries a failed request and stops after success", async () => {
  let attempts = 0;
  setFetch(async () => {
    attempts++;
    if (attempts === 1) {
      return new Response(null, { status: 500 });
    }

    return new Response(null, { status: 200 });
  });

  const monitor = createScheduler({
    url: "https://example.com/health",
    interval: 60_000,
    retries: 1,
  });

  try {
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(attempts, 2);
  } finally {
    monitor.stop();
    restoreFetch();
  }
});

test("createScheduler rejects invalid options before sending requests", () => {
  const invalidOptions = [
    [{ url: "", interval: 100 }, TypeError],
    [{ url: "not a URL", interval: 100 }, TypeError],
    [{ url: "ftp://example.com", interval: 100 }, TypeError],
    [{ url: "https://example.com", interval: 0 }, RangeError],
    [{ url: "https://example.com", interval: 100, timeout: -1 }, RangeError],
    [{ url: "https://example.com", interval: 100, retries: -1 }, RangeError],
    [{ url: "https://example.com", interval: 100, retries: 1.5 }, RangeError],
  ];

  for (const [options, errorType] of invalidOptions) {
    assert.throws(() => createScheduler(options), errorType);
  }
});

test("createScheduler prevents overlapping requests", async () => {
  let attempts = 0;
  let activeRequests = 0;
  let maximumActiveRequests = 0;
  let releaseFirstRequest;

  setFetch(async () => {
    attempts++;
    activeRequests++;
    maximumActiveRequests = Math.max(maximumActiveRequests, activeRequests);

    if (attempts === 1) {
      await new Promise((resolve) => {
        releaseFirstRequest = resolve;
      });
    }

    activeRequests--;
    return new Response(null, { status: 200 });
  });

  const monitor = createScheduler({
    url: "https://example.com/health",
    interval: 5,
  });

  try {
    await new Promise((resolve) => setImmediate(resolve));
    await wait(25);
    assert.equal(attempts, 1);

    releaseFirstRequest();
    await waitFor(() => attempts === 2);
    assert.equal(maximumActiveRequests, 1);
  } finally {
    monitor.stop();
    restoreFetch();
  }
});

test("monitor supports idempotent start, runNow, stop, and restart", async () => {
  let attempts = 0;
  setFetch(async () => {
    attempts++;
    return new Response(null, { status: 200 });
  });

  const monitor = createScheduler({
    url: "https://example.com/health",
    interval: 60_000,
  });

  try {
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(monitor.isRunning, true);
    assert.equal(attempts, 1);

    monitor.start();
    assert.equal(attempts, 1);

    await monitor.runNow();
    assert.equal(attempts, 2);

    monitor.stop();
    assert.equal(monitor.isRunning, false);
    await wait(10);
    assert.equal(attempts, 2);

    monitor.start();
    await waitFor(() => attempts === 3);
    monitor.stop();
  } finally {
    monitor.stop();
    restoreFetch();
  }
});

test("runNow rejects when the health check fails after retries", async () => {
  setFetch(async () => new Response(null, { status: 503 }));

  const monitor = createScheduler({
    url: "https://example.com/health",
    interval: 60_000,
    retries: 1,
  });

  try {
    await assert.rejects(monitor.runNow(), {
      message: "Health check failed with status 503",
    });
  } finally {
    monitor.stop();
    restoreFetch();
  }
});

test("stop aborts an in-flight request", async () => {
  let requestSignal;
  let attempts = 0;
  setFetch((_url, { signal }) => {
    attempts++;
    if (attempts === 1) {
      requestSignal = signal;
      return new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      });
    }

    return Promise.resolve(new Response(null, { status: 200 }));
  });

  const monitor = createScheduler({
    url: "https://example.com/health",
    interval: 60_000,
  });

  try {
    await new Promise((resolve) => setImmediate(resolve));
    monitor.stop();
    assert.equal(requestSignal.aborted, true);
    monitor.start();
    await waitFor(() => attempts === 2);
    monitor.stop();
    assert.equal(monitor.isRunning, false);
  } finally {
    monitor.stop();
    restoreFetch();
  }
});
