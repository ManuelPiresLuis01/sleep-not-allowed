# Java integration guide

## Introduction

Sleep Not Allowed can monitor a Java API through a reachable HTTP health-check endpoint. This guide uses Spring Boot.

Sleep Not Allowed runs independently in Node.js. The target Java application does not need Node.js installed and does not install the npm package as a native dependency.

```text
Target Application:
Java / Spring Boot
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

The Node.js process sends HTTP `GET` requests to `/health`. The Java application only provides the endpoint.

## Prerequisites

- Java 17 or newer
- Spring Boot 3.2 or newer
- Maven or Gradle
- Node.js 20 or newer and npm in a separate monitoring environment
- A reachable health-check URL

Create a Spring Boot project with Spring Web, or add `spring-boot-starter-web` to an existing project.

## Creating the Health Check Endpoint

Create `src/main/java/com/example/demo/HealthController.java`:

```java
package com.example.demo;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "ok"));
    }
}
```

The response is HTTP 200 with JSON:

```json
{"status":"ok"}
```

Ensure the main application class is in the same base package or a parent package, for example `com.example.demo`.

## Running the Application

With a Maven wrapper:

```bash
./mvnw spring-boot:run
```

With Maven installed:

```bash
mvn spring-boot:run
```

With a Gradle wrapper:

```bash
./gradlew bootRun
```

With Gradle installed:

```bash
gradle bootRun
```

The default local health URL is:

```text
http://localhost:8080/health
```

Confirm:

```bash
curl -i http://localhost:8080/health
```

## Installing Sleep Not Allowed

Installation happens in a separate Node.js monitoring environment, not in the Java project.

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

For a local test, set `url` to `http://localhost:8080/health`. The Node.js monitor must be able to reach the Java host.

## Production Deployment

Use the deployed public health-check URL:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a host that remains active independently of the Java application. A separate VPS, container, or always-on process is suitable.

If the Java application and Node.js monitor share the same sleeping hosting environment, the monitor may sleep too. That defeats the purpose of generating independent inbound traffic.

## Troubleshooting

### Endpoint returning errors

- Confirm `/health` returns HTTP 200.
- Check Spring Boot logs.
- Ensure Spring Security does not require authentication.
- Test with `curl -i`.

### Connection timeout

- Increase `timeout` only when the endpoint legitimately needs more time.
- Confirm DNS, firewall, and security-group rules allow the Node.js host to connect.
- Verify Spring Boot listens on `0.0.0.0` or an appropriate interface.

### Incorrect URL

- Use an absolute `http://` or `https://` URL.
- For production, use the public hostname, not `localhost`.
- If the application uses a context path, include it in the URL.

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
- [Spring Boot documentation](https://docs.spring.io/spring-boot/)
