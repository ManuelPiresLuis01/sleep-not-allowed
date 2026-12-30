# Ruby integration guide

## Introduction

Sleep Not Allowed can monitor a Ruby API through a reachable HTTP health-check endpoint. This guide covers Ruby on Rails and Sinatra.

Sleep Not Allowed runs independently in Node.js. The target Ruby application does not need Node.js installed and does not install the npm package as a native dependency.

```text
Target Application:
Ruby / Rails / Sinatra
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

The Node.js process sends HTTP `GET` requests to `/health`. The Ruby application only provides the endpoint.

## Prerequisites

- Ruby 3.2 or newer
- One framework:
  - Ruby on Rails 7.1 or newer
  - Sinatra 4.0 or newer
- Bundler
- Node.js 20 or newer and npm in a separate monitoring environment
- A reachable health-check URL

Install Sinatra:

```bash
gem install sinatra
```

For Rails, use the Rails gem and the framework's project generator.

## Creating the Health Check Endpoint

The endpoint should return HTTP 200.

### Ruby on Rails

In `config/routes.rb`:

```ruby
Rails.application.routes.draw do
  get "/health", to: "health#show"
end
```

Create `app/controllers/health_controller.rb`:

```ruby
class HealthController < ApplicationController
  def show
    render json: { status: "ok" }, status: :ok
  end
end
```

Run:

```bash
bin/rails server -b 0.0.0.0 -p 3000
```

Local health URL:

```text
http://localhost:3000/health
```

If your Rails application has authentication or CSRF protection in `ApplicationController`, the health action may inherit those behaviors. For a public health endpoint, keep the controller independent or explicitly skip authentication and CSRF handling where appropriate.

### Sinatra

Create `app.rb`:

```ruby
require "json"
require "sinatra"

set :bind, "0.0.0.0"
set :port, 3000

get "/health" do
  content_type :json
  status 200
  { status: "ok" }.to_json
end
```

Run:

```bash
ruby app.rb
```

Local health URL:

```text
http://localhost:3000/health
```

## Running the Application

Start the chosen Ruby application with the command shown above. Confirm:

```bash
curl -i http://localhost:3000/health
```

The response should have HTTP 200.

## Installing Sleep Not Allowed

Installation happens in a separate Node.js monitoring environment, not in the Ruby application.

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

For a local test, set `url` to `http://localhost:3000/health`. The Node.js monitor must be able to reach the Ruby host.

## Production Deployment

Use the deployed public health-check URL:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a host that remains active independently of the Ruby application. A separate VPS, container, or always-on process is suitable.

If the Ruby application and Node.js monitor share the same sleeping hosting environment, the monitor may sleep too. That defeats the purpose of generating independent inbound traffic.

## Troubleshooting

### Endpoint returning errors

- Confirm `/health` returns HTTP 200.
- Check Rails or Sinatra logs.
- Ensure authentication or CSRF middleware does not block the endpoint.
- Test with `curl -i`.

### Connection timeout

- Increase `timeout` only when the endpoint legitimately needs more time.
- Confirm DNS, firewall, and security-group rules allow the Node.js host to connect.
- Verify Rails or Sinatra listens on `0.0.0.0` or an appropriate interface.

### Incorrect URL

- Use an absolute `http://` or `https://` URL.
- For production, use the public hostname, not `localhost`.
- If Rails uses a route prefix or mount point, include it in the URL.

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
- [Ruby on Rails documentation](https://guides.rubyonrails.org/)
- [Sinatra documentation](https://sinatrarb.com/documentation.html)
