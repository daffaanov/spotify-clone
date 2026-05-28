# Soundspace Database Design

This document explains the database design for Soundspace, a music app that integrates with the Spotify Web API.

The database is designed for Microsoft SQL Server.

## Main Goal

The application should not store the entire Spotify music catalog locally.

Instead, the database stores:

1. Local application users.
2. Spotify OAuth tokens.
3. Cached Spotify metadata such as tracks, albums, and artists.
4. User-created or synced playlists.
5. Liked tracks.
6. Recently played tracks.
7. Playback queue.

Spotify remains the source of truth for Spotify-owned data. Local tables are used for caching and application-specific features.

---

## Database Name

```sql
SpotifyCloneDB
```

---

## Tables Overview

### 1. app_users

Stores local users of the application.

Important columns:

- `id`: Local user ID.
- `email`: User email.
- `display_name`: Display name.
- `password_hash`: Optional password hash if local login is supported.
- `spotify_user_id`: Spotify user ID after OAuth login.
- `avatar_url`: User profile image.
- `created_at`: Creation timestamp.
- `updated_at`: Last update timestamp.

Relationship:

- One user can have one Spotify token record.
- One user can own many playlists.
- One user can like many tracks.
- One user can have many recently played records.
- One user can have many queue records.

---

### 2. spotify_tokens

Stores Spotify OAuth token information per user.

Important columns:

- `id`: Token row ID.
- `user_id`: References `app_users.id`.
- `access_token`: Spotify access token.
- `refresh_token`: Spotify refresh token.
- `token_type`: Usually `Bearer`.
- `scope`: OAuth scopes granted by Spotify user.
- `expires_at`: Access token expiry datetime.
- `created_at`: Creation timestamp.
- `updated_at`: Last update timestamp.

Rules:

- `access_token` is short-lived.
- `refresh_token` is used to request a new access token.
- Token values should be encrypted in production.

Relationship:

- Many token rows can technically belong to one user, but application logic should normally keep one active token per user.

---

### 3. artists

Stores cached Spotify artist metadata.

Important columns:

- `id`: Local artist ID.
- `spotify_artist_id`: Spotify artist ID.
- `name`: Artist name.
- `image_url`: Artist image.
- `popularity`: Spotify popularity value.
- `spotify_url`: External Spotify URL.
- `created_at`: Cache creation timestamp.

Relationship:

- One artist can have many tracks through `track_artists`.
- One artist can have many albums through `album_artists`.

---

### 4. albums

Stores cached Spotify album metadata.

Important columns:

- `id`: Local album ID.
- `spotify_album_id`: Spotify album ID.
- `name`: Album name.
- `album_type`: Example: album, single, compilation.
- `release_date`: Release date from Spotify.
- `image_url`: Album cover image.
- `total_tracks`: Total tracks in album.
- `spotify_url`: External Spotify URL.
- `created_at`: Cache creation timestamp.

Relationship:

- One album can have many tracks.
- One album can have many artists through `album_artists`.

---

### 5. album_artists

Junction table between `albums` and `artists`.

Columns:

- `album_id`: References `albums.id`.
- `artist_id`: References `artists.id`.

Primary key:

```sql
(album_id, artist_id)
```

Purpose:

- Supports albums with multiple artists.
- Supports one artist having many albums.

---

### 6. tracks

Stores cached Spotify track metadata.

Important columns:

- `id`: Local track ID.
- `spotify_track_id`: Spotify track ID.
- `album_id`: References `albums.id`.
- `name`: Track name.
- `duration_ms`: Duration in milliseconds.
- `explicit`: Whether track is explicit.
- `preview_url`: Spotify preview audio URL, if available.
- `spotify_url`: External Spotify URL.
- `popularity`: Spotify popularity value.
- `track_number`: Track number inside album.
- `disc_number`: Disc number.
- `created_at`: Cache creation timestamp.

Relationship:

- One track belongs to one album.
- One track can have multiple artists through `track_artists`.
- One track can appear in many playlists.
- One track can be liked by many users.
- One track can appear in recently played and queue records.

---

### 7. track_artists

Junction table between `tracks` and `artists`.

Columns:

- `track_id`: References `tracks.id`.
- `artist_id`: References `artists.id`.

Primary key:

```sql
(track_id, artist_id)
```

Purpose:

- Supports tracks with multiple artists.
- Supports one artist having many tracks.

---

### 8. playlists

Stores user playlists.

Important columns:

- `id`: Local playlist ID.
- `user_id`: Owner, references `app_users.id`.
- `spotify_playlist_id`: Spotify playlist ID if synced from Spotify.
- `name`: Playlist name.
- `description`: Playlist description.
- `image_url`: Playlist cover image.
- `is_public`: Public/private flag.
- `is_collaborative`: Collaborative playlist flag.
- `created_at`: Creation timestamp.
- `updated_at`: Last update timestamp.

Relationship:

- One playlist belongs to one user.
- One playlist has many tracks through `playlist_tracks`.

---

### 9. playlist_tracks

Stores tracks inside playlists.

Important columns:

- `id`: Row ID.
- `playlist_id`: References `playlists.id`.
- `track_id`: References `tracks.id`.
- `added_by_user_id`: User who added the track.
- `position`: Track order inside playlist.
- `added_at`: Timestamp when added.

Rules:

- `position` controls track ordering.
- The same track can appear in multiple playlists.

Relationship:

- Many playlist track rows belong to one playlist.
- Many playlist track rows can point to the same track.

---

### 10. liked_tracks

Stores user liked or saved tracks.

Columns:

- `user_id`: References `app_users.id`.
- `track_id`: References `tracks.id`.
- `liked_at`: Timestamp when liked.

Primary key:

```sql
(user_id, track_id)
```

Purpose:

- Prevents duplicate liked tracks for the same user.

---

### 11. recently_played

Stores user's playback history.

Important columns:

- `id`: Row ID.
- `user_id`: References `app_users.id`.
- `track_id`: References `tracks.id`.
- `played_at`: Timestamp when track was played.
- `context_type`: Spotify context type, such as playlist, album, artist.
- `context_uri`: Spotify context URI.

Relationship:

- One user has many recently played records.
- One track can appear many times in playback history.

---

### 12. playback_queue

Stores local playback queue.

Important columns:

- `id`: Row ID.
- `user_id`: References `app_users.id`.
- `track_id`: References `tracks.id`.
- `position`: Queue order.
- `created_at`: Queue creation timestamp.

Relationship:

- One user can have many queued tracks.
- Queue order is controlled by `position`.

---

## Relationship Summary

```text
app_users
 ├── spotify_tokens
 ├── playlists
 │    └── playlist_tracks
 │         └── tracks
 ├── liked_tracks
 │    └── tracks
 ├── recently_played
 │    └── tracks
 └── playback_queue
      └── tracks

tracks
 ├── albums
 └── track_artists
      └── artists

albums
 └── album_artists
      └── artists
```

---

## Important Backend Rules for Codex

When generating backend code, follow these rules:

1. Use SQL Server compatible syntax.
2. Do not use `GO` in DBeaver scripts.
3. Use `UNIQUEIDENTIFIER` as the ID type.
4. Use `NEWID()` as the default UUID generator.
5. Use `DATETIME2` for datetime columns.
6. Use `BIT` for boolean columns.
7. Use Spotify IDs as external IDs:
   - `spotify_user_id`
   - `spotify_artist_id`
   - `spotify_album_id`
   - `spotify_track_id`
   - `spotify_playlist_id`
8. Never treat local UUID `id` as Spotify ID.
9. Always check whether cached Spotify metadata already exists before inserting.
10. Use many-to-many tables for:
    - track artists
    - album artists
11. Use `playlist_tracks.position` for playlist ordering.
12. Use `playback_queue.position` for queue ordering.
13. Keep Spotify token refresh logic separate from user profile logic.
14. Do not store raw passwords. Store only password hash.
15. In production, encrypt Spotify tokens.

---

## Recommended Backend Modules

Suggested backend structure:

```text
auth
 ├── SpotifyOAuthController
 ├── SpotifyOAuthService
 └── TokenService

users
 ├── UserController
 ├── UserService
 └── UserRepository

spotify
 ├── SpotifyApiClient
 ├── SpotifyTrackService
 ├── SpotifyAlbumService
 └── SpotifyArtistService

library
 ├── LikedTrackController
 ├── LikedTrackService
 └── LikedTrackRepository

playlist
 ├── PlaylistController
 ├── PlaylistService
 ├── PlaylistRepository
 └── PlaylistTrackRepository

playback
 ├── PlaybackController
 ├── RecentlyPlayedService
 ├── QueueService
 └── PlaybackRepository
```

---

## Recommended API Features

Minimum features for MVP:

1. Login with Spotify OAuth.
2. Save Spotify token.
3. Search tracks using Spotify API.
4. Cache selected track, album, and artist data.
5. Create local playlist.
6. Add track to playlist.
7. Remove track from playlist.
8. Like or unlike track.
9. Get liked tracks.
10. Store recently played tracks.
11. Manage playback queue.

---

## SQL Server Table Creation Script

Use this script only after selecting the correct database in DBeaver.

```sql
CREATE TABLE app_users (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    email NVARCHAR(255) NOT NULL UNIQUE,
    display_name NVARCHAR(255) NOT NULL,
    password_hash NVARCHAR(500) NULL,
    spotify_user_id NVARCHAR(100) NULL UNIQUE,
    avatar_url NVARCHAR(1000) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    updated_at DATETIME2 NULL
);

CREATE TABLE spotify_tokens (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    access_token NVARCHAR(MAX) NOT NULL,
    refresh_token NVARCHAR(MAX) NOT NULL,
    token_type NVARCHAR(50) NOT NULL DEFAULT 'Bearer',
    scope NVARCHAR(MAX) NULL,
    expires_at DATETIME2 NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    updated_at DATETIME2 NULL,

    CONSTRAINT fk_spotify_tokens_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE
);

CREATE TABLE artists (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    spotify_artist_id NVARCHAR(100) NOT NULL UNIQUE,
    name NVARCHAR(255) NOT NULL,
    image_url NVARCHAR(1000) NULL,
    popularity INT NULL,
    spotify_url NVARCHAR(1000) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE albums (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    spotify_album_id NVARCHAR(100) NOT NULL UNIQUE,
    name NVARCHAR(255) NOT NULL,
    album_type NVARCHAR(50) NULL,
    release_date NVARCHAR(50) NULL,
    image_url NVARCHAR(1000) NULL,
    total_tracks INT NULL,
    spotify_url NVARCHAR(1000) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE album_artists (
    album_id UNIQUEIDENTIFIER NOT NULL,
    artist_id UNIQUEIDENTIFIER NOT NULL,

    PRIMARY KEY (album_id, artist_id),

    CONSTRAINT fk_album_artists_album
        FOREIGN KEY (album_id)
        REFERENCES albums(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_album_artists_artist
        FOREIGN KEY (artist_id)
        REFERENCES artists(id)
        ON DELETE CASCADE
);

CREATE TABLE tracks (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    spotify_track_id NVARCHAR(100) NOT NULL UNIQUE,
    album_id UNIQUEIDENTIFIER NULL,
    name NVARCHAR(255) NOT NULL,
    duration_ms INT NOT NULL,
    explicit BIT NOT NULL DEFAULT 0,
    preview_url NVARCHAR(1000) NULL,
    spotify_url NVARCHAR(1000) NULL,
    popularity INT NULL,
    track_number INT NULL,
    disc_number INT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT fk_tracks_album
        FOREIGN KEY (album_id)
        REFERENCES albums(id)
        ON DELETE SET NULL
);

CREATE TABLE track_artists (
    track_id UNIQUEIDENTIFIER NOT NULL,
    artist_id UNIQUEIDENTIFIER NOT NULL,

    PRIMARY KEY (track_id, artist_id),

    CONSTRAINT fk_track_artists_track
        FOREIGN KEY (track_id)
        REFERENCES tracks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_track_artists_artist
        FOREIGN KEY (artist_id)
        REFERENCES artists(id)
        ON DELETE CASCADE
);

CREATE TABLE playlists (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    spotify_playlist_id NVARCHAR(100) NULL UNIQUE,
    name NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX) NULL,
    image_url NVARCHAR(1000) NULL,
    is_public BIT NOT NULL DEFAULT 0,
    is_collaborative BIT NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    updated_at DATETIME2 NULL,

    CONSTRAINT fk_playlists_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE
);

CREATE TABLE playlist_tracks (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    playlist_id UNIQUEIDENTIFIER NOT NULL,
    track_id UNIQUEIDENTIFIER NOT NULL,
    added_by_user_id UNIQUEIDENTIFIER NULL,
    position INT NOT NULL,
    added_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT fk_playlist_tracks_playlist
        FOREIGN KEY (playlist_id)
        REFERENCES playlists(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_playlist_tracks_track
        FOREIGN KEY (track_id)
        REFERENCES tracks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_playlist_tracks_user
        FOREIGN KEY (added_by_user_id)
        REFERENCES app_users(id)
);

CREATE TABLE liked_tracks (
    user_id UNIQUEIDENTIFIER NOT NULL,
    track_id UNIQUEIDENTIFIER NOT NULL,
    liked_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    PRIMARY KEY (user_id, track_id),

    CONSTRAINT fk_liked_tracks_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_liked_tracks_track
        FOREIGN KEY (track_id)
        REFERENCES tracks(id)
        ON DELETE CASCADE
);

CREATE TABLE recently_played (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    track_id UNIQUEIDENTIFIER NOT NULL,
    played_at DATETIME2 NOT NULL,
    context_type NVARCHAR(100) NULL,
    context_uri NVARCHAR(500) NULL,

    CONSTRAINT fk_recently_played_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_recently_played_track
        FOREIGN KEY (track_id)
        REFERENCES tracks(id)
        ON DELETE CASCADE
);

CREATE TABLE playback_queue (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    track_id UNIQUEIDENTIFIER NOT NULL,
    position INT NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT fk_playback_queue_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_playback_queue_track
        FOREIGN KEY (track_id)
        REFERENCES tracks(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_tracks_name
ON tracks(name);

CREATE INDEX idx_artists_name
ON artists(name);

CREATE INDEX idx_albums_name
ON albums(name);

CREATE INDEX idx_playlist_tracks_playlist_position
ON playlist_tracks(playlist_id, position);

CREATE INDEX idx_recently_played_user_played_at
ON recently_played(user_id, played_at DESC);
```

---

## Notes for Future Development

Possible improvements:

1. Add table for podcast episodes if needed.
2. Add table for user devices if implementing Spotify Connect-like behavior.
3. Add table for search history.
4. Add table for follow relationships between users.
5. Add table for playlist collaborators.
6. Add soft delete columns such as `deleted_at`.
7. Add `updated_at` to cached metadata tables.
8. Add background job to refresh stale cached Spotify data.

---

## Current Implementation Status

The first application implementation has been scaffolded in this repository:

- `frontend`: React, TypeScript, and Vite Spotify-style UI.
- `backend`: Java Spring Boot backend that owns Spotify OAuth and Spotify Web API calls.
- `README.md`: Local setup, Spotify developer dashboard setup, and run commands.

Current backend behavior:

1. Redirects users to Spotify OAuth from `/api/auth/login`.
2. Handles Spotify OAuth callback at `/api/auth/callback`.
3. Stores Spotify access and refresh tokens in the server-side HTTP session.
4. Refreshes the access token when it expires.
5. Exposes backend API routes for profile, playlists, top tracks, recently played tracks, saved albums, and search.

Current frontend behavior:

1. Shows a Spotify-inspired login screen.
2. Uses the backend for auth status and all Spotify API data.
3. Displays the connected user's profile, playlists, top tracks, recently played tracks, and saved albums.
4. Provides a search UI that calls the backend search endpoint.

Important note:

The database schema in this document has not been wired into the application yet. The current version uses session-based token storage so the OAuth and API flow can be tested first. The next backend milestone should add SQL Server persistence using these tables, starting with:

1. `app_users`
2. `spotify_tokens`
3. cached metadata tables for `tracks`, `albums`, and `artists`
4. `playlists` and `playlist_tracks`
