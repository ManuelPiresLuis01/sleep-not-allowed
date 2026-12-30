# Python integration guide

## Introduction

This guide shows how to monitor a Python API with Sleep Not Allowed.

The setup has two separate parts:

1. Your Python API provides a `/health` endpoint.
2. A Node.js process runs Sleep Not Allowed and calls that endpoint periodically.

```text
Python API
    |
    | /health returns HTTP 200
    |
    v
Sleep Not Allowed
Running separately in Node.js
    |
    v
Periodic HTTP GET requests
```

Your Python application does not install Sleep Not Allowed. It does not need Node.js installed.

Sleep Not Allowed is only installed in the separate Node.js monitoring environment.

## Prerequisites

You need:

- Python 3.10 or newer
- One of these frameworks:
  - FastAPI with Uvicorn
  - Flask 3 or newer
  - Django 5 or newer
- Node.js 20 or newer and npm in a separate monitoring environment
- A health-check URL that the Node.js monitor can reach

Install only the framework you use:

```bash
# FastAPI
python -m pip install fastapi uvicorn

# Flask
python -m pip install flask

# Django
python -m pip install django
```

## Creating the Health Check Endpoint

The `/health` endpoint should return HTTP 200. The response body can be simple JSON.

Choose one framework below.

### FastAPI

Create `main.py`:

```python
from fastapi import FastAPI

app = FastAPI()


@app.get("/health")
async def health():
    return {"status": "ok"}
```

Start it:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

Health URL:

```text
http://localhost:8000/health
```

### Flask

Create `app.py`:

```python
from flask import Flask, jsonify

app = Flask(__name__)


@app.get("/health")
def health():
    return jsonify({"status": "ok"}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000)
```

Start it:

```bash
python app.py
```

Health URL:

```text
http://localhost:8000/health
```

### Django

In an existing Django project, create a health app:

```bash
python manage.py startapp health
```

Add `"health"` to `INSTALLED_APPS` in `settings.py`.

Create `health/views.py`:

```python
from django.http import JsonResponse


def health(request):
    return JsonResponse({"status": "ok"}, status=200)
```

Create `health/urls.py`:

```python
from django.urls import path

from .views import health

urlpatterns = [
    path("health/", health),
]
```

In the project's main `urls.py`, include the health URLs:

```python
from django.urls import include, path

urlpatterns = [
    path("", include("health.urls")),
]
```

Start it:

```bash
python manage.py runserver 0.0.0.0:8000
```

Health URL:

```text
http://localhost:8000/health/
```

Use `/health/` for Django. Django may redirect `/health` to `/health/`.

## Running the Application

Keep the Python application running.

Test the endpoint in a browser or terminal:

```bash
curl -i http://localhost:8000/health
```

For Django, use:

```bash
curl -i http://localhost:8000/health/
```

The response status must be `200`.

## Installing Sleep Not Allowed

Create a separate folder for the Node.js monitor:

```bash
mkdir sleep-not-allowed-monitor
cd sleep-not-allowed-monitor
npm init -y
npm install sleep-not-allowed
```

Do not run this command inside your Python virtual environment.

## Configuring Sleep Not Allowed

In the Node.js monitor folder, create `monitor.mjs`:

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

Configuration:

- `url`: full health-check URL. It must start with `http://` or `https://`.
- `interval`: wait time in milliseconds after one check finishes.
- `timeout`: maximum time in milliseconds for each request attempt.
- `retries`: extra attempts after a failed request. `2` means three attempts total.

For testing locally, replace `url` with:

```js
url: "http://localhost:8000/health"
```

For Django, use:

```js
url: "http://localhost:8000/health/"
```

The monitor starts automatically.

## Starting the Monitor

In the Node.js monitor folder, run:

```bash
node monitor.mjs
```

What happens:

1. Sleep Not Allowed sends an HTTP `GET` immediately.
2. It waits for the request to finish.
3. It waits for `interval`.
4. It sends another request.

The monitor does not send overlapping requests.

For a local test, the Node.js process must be able to reach the Python application on `localhost`.

## Production Deployment

In production, use the public URL of your deployed API:

```js
url: "https://api.example.com/health"
```

Run the Node.js monitor on a separate host that stays active:

- A VPS
- A container on a host that stays active
- An always-on server or process

The monitor must remain active independently of your Python application.

If the Python application and Node.js monitor are hosted in the same environment that sleeps, both may sleep. The monitor would then stop sending requests and would not prevent sleep.

## Troubleshooting

### The endpoint returns an error

- Open the health URL in a browser.
- Run `curl -i` and check the status.
- Confirm the endpoint returns HTTP 200.
- Check Python application logs.
- Make sure authentication does not block `/health`.

### The monitor times out

- Check that the Python application is running.
- Check that the URL is correct.
- Check firewall and hosting-network rules.
- Increase `timeout` only if the endpoint legitimately takes longer.

### The URL is wrong

- Use a full URL including `http://` or `https://`.
- Use the public hostname in production.
- Do not use `localhost` from a different computer.
- For Django, use `/health/`.

### The monitor stopped

- Check the Node.js terminal for errors.
- Keep the Node.js process supervised by a process manager or container.
- Confirm the hosting environment did not stop the process.

### The hosting provider blocks the monitor

- Some providers block outbound traffic.
- Some serverless providers stop long-running processes.
- Use a host that allows a continuously running Node.js process.

## Additional Resources

- [Sleep Not Allowed repository](https://github.com/ManuelPiresLuis01/sleep-not-allowed)
- [Sleep Not Allowed on npm](https://www.npmjs.com/package/sleep-not-allowed)
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [Flask documentation](https://flask.palletsprojects.com/)
- [Django documentation](https://docs.djangoproject.com/)
