# Hackathon Team Registration

A web application built with **HTML, CSS, JavaScript, jQuery, and PHP** for registering hackathon teams, validating team details and member emails, persisting submissions to `data/registrations.jsonl`, and displaying a formatted, printable registration confirmation.

## Project Structure

```
hackathon-registration/
  index.html
  css/style.css
  js/app.js
  submit.php
  data/.htaccess
  Dockerfile
  README.md
```

## Run Locally

### 1. Using PHP Built-in Server
From inside the `hackathon-registration` directory, run:

```bash
php -S localhost:8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

### 2. Using Docker
Build and run the container from inside the `hackathon-registration` directory:

```bash
docker build -t hackathon-registration .
docker run -p 8080:80 hackathon-registration
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

## Deploy to Render or Railway from GitHub

1. Push the `hackathon-registration` project to a GitHub repository.
2. **On Render**:
   - Create a new **Web Service** and connect your GitHub repository.
   - Set **Environment** to **Docker** (Render will detect the `Dockerfile` automatically).
   - Deploy the service.
3. **On Railway**:
   - Create a new project → **Deploy from GitHub repo** and select your repository.
   - Railway will detect the `Dockerfile`, build the `php:8.2-apache` image, and expose port `80`.

> **Important Note on Persistence:** Registrations are appended to `data/registrations.jsonl`. On platforms with ephemeral filesystems (such as Render free tier or Railway without an attached volume), saved registrations are lost whenever the container restarts or redeploys. Attach a persistent disk/volume mounted to `/var/www/html/data` if you need durable file storage.
