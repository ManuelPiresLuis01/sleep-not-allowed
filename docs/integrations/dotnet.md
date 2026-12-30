# C# / .NET integration guide

## Introduction

Sleep Not Allowed can monitor a C#/.NET API through a reachable HTTP health-check endpoint. This guide uses ASP.NET Core.

Sleep Not Allowed runs independently in Node.js. The target ASP.NET Core application does not need Node.js installed and does not install the npm package as a native dependency.

```text
Target Application:
C# / ASP.NET Core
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

The Node.js process sends HTTP `GET` requests to `/health`. The ASP.NET Core application only provides the endpoint.

## Prerequisites

- .NET 8 SDK or newer
- ASP.NET Core
- Node.js 20 or newer and npm in a separate monitoring environment
- A reachable health-check URL

Create a web API project:

```bash
dotnet new webapi -n HealthApi
cd HealthApi
```

## Creating the Health Check Endpoint

For a minimal ASP.NET Core API, replace `Program.cs` with:

```csharp
using Microsoft.AspNetCore.Http.Json;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/health", () =>
    Results.Ok(new { status = "ok" }));

app.Run();
```

The endpoint returns HTTP 200 with JSON:

```json
{"status":"ok"}
```

For a controller-based API, create `Controllers/HealthController.cs`:

```csharp
using Microsoft.AspNetCore.Mvc;

namespace HealthApi.Controllers;

[ApiController]
[Route("[controller]")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new { status = "ok" });
    }
}
```

This controller route is `/Health` or `/health` depending on case-sensitive routing. The exact route is case-insensitive by default on ASP.NET Core. The minimal API example is simpler and uses `/health`.

## Running the Application

Run:

```bash
dotnet run
```

The local URL is shown by the application, commonly:

```text
http://localhost:5000/health
```

Or HTTPS:

```text
https://localhost:5001/health
```

Confirm:

```bash
curl -i http://localhost:5000/health
```

Use the actual port shown by `dotnet run`.

## Installing Sleep Not Allowed

Installation happens in a separate Node.js monitoring environment, not in the .NET application.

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

For a local test, set `url` to the actual local URL shown by `dotnet run`, for example `http://localhost:5000/health`. The Node.js monitor must be able to reach the .NET host.

## Production Deployment

Use the deployed public health-check URL:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a host that remains active independently of the ASP.NET Core application. A separate VPS, container, or always-on process is suitable.

If the ASP.NET Core application and Node.js monitor share the same sleeping hosting environment, the monitor may sleep too. That defeats the purpose of generating independent inbound traffic.

## Troubleshooting

### Endpoint returning errors

- Confirm `/health` returns HTTP 200.
- Check ASP.NET Core logs.
- Ensure authorization middleware does not require authentication.
- Test with `curl -i`.

### Connection timeout

- Increase `timeout` only when the endpoint legitimately needs more time.
- Confirm DNS, firewall, and security-group rules allow the Node.js host to connect.
- Verify Kestrel listens on `0.0.0.0` or an appropriate interface.

### Incorrect URL

- Use an absolute `http://` or `https://` URL.
- For production, use the public hostname, not `localhost`.
- Use the actual port shown by `dotnet run`.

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
- [ASP.NET Core documentation](https://learn.microsoft.com/aspnet/core/)
