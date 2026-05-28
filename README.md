# Soundspace

A Spotify-inspired frontend built with React and a Spring Boot backend that connects to the Spotify Web API.

## Project Structure

- `frontend` - Vite, React, TypeScript UI.
- `backend` - Java 21 Spring Boot API that handles Spotify OAuth and proxies Spotify API calls.
- `lat.md` - Database design notes for a later persistence layer.

## Spotify Developer Setup

1. Create an app at <https://developer.spotify.com/dashboard>.
   Use an app name such as `Soundspace`; Spotify does not allow app names that start with `Spot`.
2. Add this redirect URI to the Spotify app:

```text
http://localhost:8080/api/auth/callback
```

3. Copy `backend/.env.example` to your own environment variables, or set these values in your terminal:

```powershell
$env:SPOTIFY_CLIENT_ID="your_spotify_client_id"
$env:SPOTIFY_CLIENT_SECRET="your_spotify_client_secret"
$env:SPOTIFY_REDIRECT_URI="http://localhost:8080/api/auth/callback"
$env:FRONTEND_URL="http://localhost:5173"
```

## Run Backend

```powershell
cd backend
mvn spring-boot:run
```

If `mvn` or `java` is not on your PATH, this repo also has a local Maven install under `tools/` and Java was detected at `C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot`:

```powershell
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot"
$env:Path="$env:JAVA_HOME\bin;D:\Kerja\Code\spotify-clone\tools\apache-maven-3.9.16\bin;$env:Path"
cd backend
mvn.cmd spring-boot:run
```

## Run Frontend

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open <http://localhost:5173> and continue with Spotify.
