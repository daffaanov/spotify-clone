package com.spotifyclone.spotify;

import jakarta.servlet.http.HttpSession;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class SpotifyApiService {
    private final SpotifyAuthService authService;
    private final WebClient spotifyClient;

    public SpotifyApiService(SpotifyAuthService authService, WebClient.Builder webClientBuilder) {
        this.authService = authService;
        this.spotifyClient = webClientBuilder.baseUrl("https://api.spotify.com/v1").build();
    }

    public Object me(HttpSession session) {
        return get(session, "/me");
    }

    public Object playlists(HttpSession session) {
        return get(session, "/me/playlists?limit=20");
    }

    public Object topTracks(HttpSession session) {
        return get(session, "/me/top/tracks?limit=12&time_range=medium_term");
    }

    public Object recentlyPlayed(HttpSession session) {
        return get(session, "/me/player/recently-played?limit=12");
    }

    public Object savedAlbums(HttpSession session) {
        return get(session, "/me/albums?limit=12");
    }

    public Object search(HttpSession session, String query) {
        SpotifyToken token = token(session);
        return spotifyClient.get()
            .uri(uriBuilder -> uriBuilder
                .path("/search")
                .queryParam("q", query)
                .queryParam("type", "track,artist,album,playlist")
                .queryParam("limit", "6")
                .build())
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token.getAccessToken())
            .retrieve()
            .bodyToMono(Object.class)
            .block();
    }

    private Object get(HttpSession session, String pathAndQuery) {
        SpotifyToken token = token(session);
        return spotifyClient.get()
            .uri(pathAndQuery)
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token.getAccessToken())
            .retrieve()
            .bodyToMono(Object.class)
            .block();
    }

    private SpotifyToken token(HttpSession session) {
        SpotifyToken token = (SpotifyToken) session.getAttribute(SpotifyAuthService.TOKEN_SESSION_KEY);
        if (token == null) {
            throw new SpotifyAuthenticationException("Login with Spotify first.");
        }
        if (token.isExpired()) {
            token = authService.refresh(token);
            session.setAttribute(SpotifyAuthService.TOKEN_SESSION_KEY, token);
        }
        return token;
    }

    public Map<String, Object> status(HttpSession session) {
        SpotifyToken token = (SpotifyToken) session.getAttribute(SpotifyAuthService.TOKEN_SESSION_KEY);
        return authService.publicStatus(token);
    }
}
