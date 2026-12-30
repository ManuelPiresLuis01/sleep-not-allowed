# SLEEP-NOT-ALLOWED

[![npm version](https://img.shields.io/npm/v/sleep-not-allowed)](https://www.npmjs.com/package/sleep-not-allowed)
[![npm downloads](https://img.shields.io/npm/dt/sleep-not-allowed)](https://www.npmjs.com/package/sleep-not-allowed)
[![license](https://img.shields.io/npm/l/sleep-not-allowed)](LICENSE)

A Node.js package for APIs and backends that need periodic HTTP requests to prevent applications hosted on services with sleep or inactivity policies from going idle.

`sleep-not-allowed` runs in a Node.js environment, but the target API can be built with any language or stack that exposes an HTTP endpoint. The package does not create or host the API or its health-check endpoint; it only calls the URL you configure.

## Why use sleep-not-allowed?

Some hosting platforms suspend or scale down applications that receive no traffic for a period of time. `sleep-not-allowed` sends periodic requests to an existing health endpoint so your API continues receiving traffic while the scheduler is running.

The following examples show inactivity behavior documented by some hosting providers:

| Platform                                                                                  | Inactivity behavior                                                                                                       |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Render Free web service](https://render.com/docs/free#spinning-down-on-idle)             | Spins down after 15 minutes without inbound traffic.                                                                      |
| [Koyeb Free Instance](https://www.koyeb.com/docs/run-and-scale/scale-to-zero#idle-period) | Scales to zero after 1 hour without traffic.                                                                              |
| [Railway Free](https://docs.railway.com/reference/pricing/plans)                          | No fixed inactivity timeout is listed in the current plan documentation; usage is subject to included credits and limits. |
| [Heroku Eco Dyno](https://devcenter.heroku.com/articles/dyno-sleeping)                    | Sleeps after 30 minutes of inactivity. Eco is a paid dyno plan, not a free tier.                                          |

These values and policies may change. Always check your hosting provider's current documentation.

## How it works

When `sleepNotAllowed` is called, the package:

1. Sends an HTTP `GET` request immediately to the configured URL.
2. Waits for the check to finish before scheduling the next one, so checks do
   not overlap.
3. Aborts each request when its timeout is reached.
4. Retries failed requests according to `retries`.

A response is successful when `response.ok` is `true`. If all attempts fail,
the error is logged and the monitor continues after the configured interval.

## Installation

```bash
npm install sleep-not-allowed
```

## Usage

### Basic usage

```js
import { sleepNotAllowed } from "sleep-not-allowed";

sleepNotAllowed({
  url: "https://your-api.example.com/health",
  interval: 5 * 60 * 1000,
});
```

The first request is sent immediately. Each subsequent request starts five
minutes after the previous check has finished.

### Complete configuration

```js
import { sleepNotAllowed } from "sleep-not-allowed";

const monitor = sleepNotAllowed({
  url: "https://api.example.com/health",
  interval: 60_000,
  timeout: 5_000,
  retries: 2,
});

// Stop scheduled requests and abort an in-flight check when needed.
monitor.stop();

// Start the monitor again.
monitor.start();

// Run a check immediately. This rejects if the check fails after all retries.
await monitor.runNow();
```

The monitor starts automatically when `sleepNotAllowed` is called. Calling
`start()` more than once has no effect while it is already running. `runNow()`
does not start the schedule when the monitor is stopped; it runs a single check.
If a check is already in progress, `runNow()` returns the promise for that check
instead of starting another one.

Configuration is validated before the monitor starts. The URL must be an
absolute HTTP or HTTPS URL, `interval` and `timeout` must be positive timer
delays, and `retries` must be a non-negative safe integer.

### Start it when a Node.js API starts listening

The package can be initialized inside the `listen` callback so the scheduler starts after the API is ready to receive requests:

```js
import { createServer } from "node:http";
import { sleepNotAllowed } from "sleep-not-allowed";

const port = Number(process.env.PORT) || 3000;
const server = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }

  response.writeHead(404);
  response.end();
});

server.listen(port, () => {
  const monitor = sleepNotAllowed({
    url: "https://your-public-api.example.com/health",
    interval: 5 * 60 * 1000,
  });

  server.on("close", () => monitor.stop());
  console.log(`API listening on port ${port}`);
});
```

Use the deployed public URL when the goal is to generate inbound traffic for a hosted API. The target URL must point to an endpoint that already exists.

### TypeScript

The package exports the `SleepNotAllowedOptions` type:

```ts
import { sleepNotAllowed } from "sleep-not-allowed";
import type { SleepNotAllowedOptions } from "sleep-not-allowed";

const options: SleepNotAllowedOptions = {
  url: "https://api.example.com/health",
  interval: 60_000,
};

const monitor = sleepNotAllowed(options);
monitor.stop();
```

The package also exports the `SleepNotAllowedMonitor` type. The returned
monitor exposes `start()`, `stop()`, `runNow()`, and the read-only `isRunning`
property.

## 🌐 Languages and technologies

The technologies below are examples of languages and runtimes that can be used to build the **target API**. They are not languages supported by or required for the package. `sleep-not-allowed` is installed and executed with Node.js, while the API it calls can use any stack with an HTTP endpoint.

**Explore our integration guides.**

- [Python](docs/integrations/python.md) — FastAPI, Flask, Django
- [PHP](docs/integrations/php.md) — Laravel, Symfony
- [Java](docs/integrations/java.md) — Spring Boot
- [C# / .NET](docs/integrations/dotnet.md) — ASP.NET Core
- [Go](docs/integrations/go.md) — Gin, Echo, net/http
- [Ruby](docs/integrations/ruby.md) — Ruby on Rails, Sinatra

See the [multi-language integration index](docs/integrations/README.md) for architecture and setup guidance.

<p>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000000" alt="JavaScript" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=ffffff" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=ffffff" alt="Python" />
  <img src="https://img.shields.io/badge/Java-ED8B00?logo=openjdk&logoColor=ffffff" alt="Java" />
  <img src="https://img.shields.io/badge/PHP-777BB4?logo=php&logoColor=ffffff" alt="PHP" />
  <img src="https://img.shields.io/badge/Go-00ADD8?logo=go&logoColor=ffffff" alt="Go" />
  <img src="https://img.shields.io/badge/Ruby-CC342D?logo=ruby&logoColor=ffffff" alt="Ruby" />
  <img src="https://img.shields.io/badge/C%23-512BD4?logo=csharp&logoColor=ffffff" alt="C sharp" />
  <img src="https://img.shields.io/badge/Kotlin-7F52FF?logo=kotlin&logoColor=ffffff" alt="Kotlin" />
  <img src="https://img.shields.io/badge/Rust-000000?logo=rust&logoColor=ffffff" alt="Rust" />
  <img src="https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=ffffff" alt="Node.js" />
</p>

## 💡 Use cases

- Keep an API hosted on Render active during periods without traffic.
- Send periodic requests to an API hosted on Railway.
- Help APIs on free hosting services avoid inactivity-based suspension.
- Keep a private or self-hosted API receiving regular health-check requests.
- Monitor a health endpoint while a deployment is running.

Sleep behavior, limits, and hosting policies vary by provider. Always check the current documentation for the platform you use.

## Configuration

```ts
interface SleepNotAllowedOptions {
  url: string;
  interval: number;
  timeout?: number;
  retries?: number;
}

interface SleepNotAllowedMonitor {
  readonly isRunning: boolean;
  start(): void;
  stop(): void;
  runNow(): Promise<void>;
}
```

| Option     | Type     | Required | Default | Description                                 |
| ---------- | -------- | -------- | ------- | ------------------------------------------- |
| `url`      | `string` | Yes      | -       | URL that receives the HTTP `GET` request.   |
| `interval` | `number` | Yes      | -       | Time between requests, in milliseconds.     |
| `timeout`  | `number` | No       | `10000` | Maximum request time, in milliseconds.      |
| `retries`  | `number` | No       | `0`     | Additional attempts after a failed request. |

The function returns a `SleepNotAllowedMonitor`. Use `stop()` to stop future
checks and abort any active request. Calling `start()` restarts the monitor.
`runNow()` runs a check immediately and rejects if the check fails after all
configured retries. The interval is measured from the end of one check to the
start of the next, preventing overlapping requests.

This is a breaking API change from v1: the return value is no longer a timer.
Replace `clearInterval(timer)` with `monitor.stop()`.

## Development

```bash
git clone https://github.com/ManuelPiresLuis01/sleep-not-allowed.git
cd sleep-not-allowed
npm install
npm run build
npm test
```

### Git hooks

Husky installs the project Git hooks when dependencies are installed. Commits
are allowed only on Gitflow branches named `feature/*`, `bugfix/*`,
`release/*`, or `hotfix/*`; direct commits and pushes from `main` or `dev` are
blocked.

Commit messages must use Conventional Commits. Accepted types are `feat`,
`fix`, `docs`, `test`, `refactor`, `perf`, `style`, `chore`, `build`, `ci`,
and `revert`; an optional scope is supported. For example:

```text
feat(scheduler): prevent overlapping checks
fix: validate timeout values
docs: explain v2 monitor lifecycle
```

Before a push, Husky runs `npm run format` followed by
`npm run format:check`. If formatting changes tracked files, review and commit
those changes before trying to push again.

## Contributors

<table>
  <tr>
    <td align="center">
      <a href="https://www.manuelpiresluis.site">
        <img src="https://avatars.githubusercontent.com/u/166626626?v=4" width="120" height="120" alt="Manuel Pires Luís" style="border-radius: 50%; object-fit: cover;" />
        <br />
        <sub><b><a href="https://github.com/ManuelPiresLuis01/">Manuel Pires Luís</a></b></sub>
      </a>
      <br />
      Software Engineer &amp; QA
    </td>
  </tr>
</table>

## License

Distributed under the [MIT License](LICENSE).
