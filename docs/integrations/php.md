# PHP integration guide

## Introduction

Sleep Not Allowed can monitor a PHP API through a reachable HTTP health-check endpoint. This guide covers Laravel and Symfony.

Sleep Not Allowed runs independently in Node.js. The target PHP application does not need Node.js installed and does not install the npm package as a native dependency.

```text
Target Application:
PHP / Laravel / Symfony
|
| HTTP Health Check Endpoint
|
v
Sleep Not Allowed
Running independently in Node.js
|
v
Periodic HTTP Requests
```

The Node.js process sends HTTP `GET` requests to `/health`. The PHP application only provides the endpoint.

## Prerequisites

- PHP 8.2 or newer
- One framework:
  - Laravel 11 or newer
  - Symfony 7 or newer
- Composer
- Node.js 20 or newer and npm in a separate monitoring environment
- A reachable health-check URL

The framework's official installer or Composer dependencies must be installed in the PHP environment.

## Creating the Health Check Endpoint

The endpoint should return HTTP 200. A JSON response is useful for diagnostics.

### Laravel

Add this route to `routes/web.php` or `routes/api.php`:

```php
<?php

use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json(['status' => 'ok'], 200);
});
```

For an API-only route, `routes/api.php` is commonly used. Laravel's API routes are prefixed with `/api` by default in newer Laravel versions, so the endpoint may become `/api/health`. To keep the exact `/health` URL, add the route to `routes/web.php` or configure your API route prefix.

Run:

```bash
php artisan serve --host=0.0.0.0 --port=8000
```

Local health URL:

```text
http://localhost:8000/health
```

### Symfony

Create `src/Controller/HealthController.php`:

```php
<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

final class HealthController extends AbstractController
{
    #[Route('/health', name: 'health', methods: ['GET'])]
    public function health(): JsonResponse
    {
        return $this->json(['status' => 'ok'], 200);
    }
}
```

Run the Symfony local server:

```bash
symfony server:start --listen-ip=0.0.0.0 --port=8000
```

Or use PHP's built-in server with the Symfony front controller:

```bash
php -S 0.0.0.0:8000 -t public public/index.php
```

Local health URL:

```text
http://localhost:8000/health
```

## Running the Application

Start the chosen PHP application with the command shown above. Confirm the endpoint:

```bash
curl -i http://localhost:8000/health
```

The response should have HTTP 200.

## Installing Sleep Not Allowed

Installation happens in a separate Node.js monitoring environment, not in the PHP application.

```bash
mkdir sleep-not-allowed-monitor
cd sleep-not-allowed-monitor
npm init -y
npm install sleep-not-allowed
```

## Configuring Sleep Not Allowed

Create `monitor.mjs`:

```js
import { sleepNotAllowed } from "sleep-not-allowed";

const monitor = sleepNotAllowed({
  url: "https://api.example.com/health",
  interval: 5 * 60 * 1000,
  timeout: 10_000,
  retries: 2,
});

process.on("SIGINT", () => {
  monitor.stop();
  process.exit(0);
});

process.on("SIGTERM", () => {
  monitor.stop();
  process.exit(0);
});
```

- `url`: absolute HTTP or HTTPS URL of the target health endpoint.
- `interval`: milliseconds between completed checks.
- `timeout`: maximum milliseconds allowed for each request attempt.
- `retries`: additional attempts after failure. `2` allows up to three attempts.

The monitor starts automatically when `sleepNotAllowed` is called.

## Starting the Monitor

Run:

```bash
node monitor.mjs
```

The first HTTP `GET` is sent immediately. The next request begins after `interval` milliseconds from the end of the previous check. Requests do not overlap.

For a local test, set `url` to `http://localhost:8000/health`. The Node.js monitor must be able to reach the PHP host.

## Production Deployment

Use the deployed public health-check URL:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a host that remains active independently of the PHP application. A separate VPS, container, or always-on process is suitable.

If the PHP application and Node.js monitor share the same sleeping hosting environment, the monitor may sleep too. That defeats the purpose of generating independent inbound traffic.

## Troubleshooting

### Endpoint returning errors

- Confirm `/health` returns HTTP 200.
- Check Laravel or Symfony logs.
- Ensure the route is not behind authentication.
- Test with `curl -i`.

### Connection timeout

- Increase `timeout` only when the endpoint legitimately needs more time.
- Confirm DNS, firewall, and security-group rules allow the Node.js host to connect.
- Verify PHP listens on `0.0.0.0` or an appropriate interface.

### Incorrect URL

- Use an absolute `http://` or `https://` URL.
- For production, use the public hostname, not `localhost`.
- In Laravel, verify whether the API route prefix made the URL `/api/health`.

### Monitor process stopped

- Check Node.js process logs.
- Keep the process supervised by systemd, Docker, PM2, or another process manager.
- Confirm the host did not suspend or terminate the process.

### Hosting provider restrictions

- Some providers restrict outbound traffic or long-lived processes.
- Serverless platforms may terminate a process before the next interval.
- Use a host that supports a continuously running Node.js process.

## Additional Resources

- [Sleep Not Allowed repository](https://github.com/ManuelPiresLuis01/sleep-not-allowed)
- [Sleep Not Allowed on npm](https://www.npmjs.com/package/sleep-not-allowed)
- [Laravel documentation](https://laravel.com/docs)
- [Symfony documentation](https://symfony.com/doc/current/index.html)
