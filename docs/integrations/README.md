# Multi-language integration guides

Sleep Not Allowed is a Node.js package that monitors an existing HTTP endpoint. It can monitor APIs built with Python, PHP, Java, C#/.NET, Go, Ruby, JavaScript, or any other stack that exposes a reachable HTTP health-check endpoint.

## Integration architecture

```text
Target Application:
Python / PHP / Java / C# / Go / Ruby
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

The target application does **not** install Sleep Not Allowed as a native dependency. The Node.js process is responsible for monitoring the external application through HTTP.

## Node.js requirement

The monitoring environment must have Node.js and npm. The target application does not need Node.js installed.

Node.js 20 or newer is recommended. The package uses modern JavaScript APIs including `fetch`, `AbortController`, and `setTimeout`. The package currently does not declare an `engines` field, so verify Node.js compatibility in your chosen hosting environment.

The monitoring process can run on a separate VPS, container, serverless function with a long-lived process, CI runner, or another host that remains active.

## Integration guides

- [Python](python.md) — FastAPI, Flask, and Django
- [PHP](php.md) — Laravel and Symfony
- [Java](java.md) — Spring Boot
- [C# / .NET](dotnet.md) — ASP.NET Core
- [Go](go.md) — Gin, Echo, and net/http
- [Ruby](ruby.md) — Ruby on Rails and Sinatra

## Before you begin

1. Create a `/health` endpoint in the target application.
2. Verify that it returns HTTP 200 from the same network where the monitor runs.
3. Install Sleep Not Allowed in a separate Node.js monitoring environment.
4. Configure the Node.js monitor with the public or reachable health-check URL.
5. Keep the Node.js process active independently of the target application.

For the package API and general Node.js usage, see the [main README](../../README.md).
