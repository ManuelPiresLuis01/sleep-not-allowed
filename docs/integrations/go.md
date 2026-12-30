# Go integration guide

## Introduction

Sleep Not Allowed can monitor a Go API through a reachable HTTP health-check endpoint. This guide covers Gin, Echo, and the standard library `net/http`.

Sleep Not Allowed runs independently in Node.js. The target Go application does not need Node.js installed and does not install the npm package as a native dependency.

```text
Target Application:
Go / Gin / Echo / net/http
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

The Node.js process sends HTTP `GET` requests to `/health`. The Go application only provides the endpoint.

## Prerequisites

- Go 1.22 or newer
- One framework:
  - Gin
  - Echo
  - Standard library `net/http`
- Node.js 20 or newer and npm in a separate monitoring environment
- A reachable health-check URL

For Gin:

```bash
go mod init example.com/healthapi
go get github.com/gin-gonic/gin
```

For Echo:

```bash
go mod init example.com/healthapi
go get github.com/labstack/echo/v4
```

For `net/http`, initialize a module:

```bash
go mod init example.com/healthapi
```

## Creating the Health Check Endpoint

The endpoint should return HTTP 200.

### Gin

Create `main.go`:

```go
package main

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func main() {
	r := gin.Default()
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
	r.Run("0.0.0.0:8000")
}
```

Run:

```bash
go run .
```

### Echo

Create `main.go`:

```go
package main

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

func main() {
	e := echo.New()
	e.GET("/health", func(c echo.Context) error {
		return c.JSON(http.StatusOK, map[string]string{"status": "ok"})
	})
	e.Start("0.0.0.0:8000")
}
```

Run:

```bash
go run .
```

### net/http

Create `main.go`:

```go
package main

import (
	"encoding/json"
	"log"
	"net/http"
)

func health(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

func main() {
	http.HandleFunc("/health", health)
	log.Fatal(http.ListenAndServe("0.0.0.0:8000", nil))
}
```

Run:

```bash
go run .
```

Local health URL for all three examples:

```text
http://localhost:8000/health
```

## Running the Application

Start the chosen Go application with `go run .`. Confirm:

```bash
curl -i http://localhost:8000/health
```

The response should have HTTP 200.

## Installing Sleep Not Allowed

Installation happens in a separate Node.js monitoring environment, not in the Go module.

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

For a local test, set `url` to `http://localhost:8000/health`. The Node.js monitor must be able to reach the Go host.

## Production Deployment

Use the deployed public health-check URL:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a host that remains active independently of the Go application. A separate VPS, container, or always-on process is suitable.

If the Go application and Node.js monitor share the same sleeping hosting environment, the monitor may sleep too. That defeats the purpose of generating independent inbound traffic.

## Troubleshooting

### Endpoint returning errors

- Confirm `/health` returns HTTP 200.
- Check Go application logs.
- Ensure middleware does not require authentication.
- Test with `curl -i`.

### Connection timeout

- Increase `timeout` only when the endpoint legitimately needs more time.
- Confirm DNS, firewall, and security-group rules allow the Node.js host to connect.
- Verify the Go server listens on `0.0.0.0` or an appropriate interface.

### Incorrect URL

- Use an absolute `http://` or `https://` URL.
- For production, use the public hostname, not `localhost`.
- If the server uses another port, include that port in the URL.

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
- [Gin documentation](https://gin-gonic.com/docs/)
- [Echo documentation](https://echo.labstack.com/docs/)
- [Go net/http documentation](https://pkg.go.dev/net/http)
