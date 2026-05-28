package com.spotifyclone.web;

import com.spotifyclone.spotify.SpotifyApiService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/spotify")
public class SpotifyController {
    private final SpotifyApiService spotifyApiService;

    public SpotifyController(SpotifyApiService spotifyApiService) {
        this.spotifyApiService = spotifyApiService;
    }

    @GetMapping("/status")
    public Object status(HttpSession session) {
        return spotifyApiService.status(session);
    }

    @GetMapping("/me")
    public Object me(HttpSession session) {
        return spotifyApiService.me(session);
    }

    @GetMapping("/playlists")
    public Object playlists(HttpSession session) {
        return spotifyApiService.playlists(session);
    }

    @GetMapping("/top-tracks")
    public Object topTracks(HttpSession session) {
        return spotifyApiService.topTracks(session);
    }

    @GetMapping("/recently-played")
    public Object recentlyPlayed(HttpSession session) {
        return spotifyApiService.recentlyPlayed(session);
    }

    @GetMapping("/albums")
    public Object savedAlbums(HttpSession session) {
        return spotifyApiService.savedAlbums(session);
    }

    @GetMapping("/search")
    public Object search(@RequestParam String q, HttpSession session) {
        return spotifyApiService.search(session, q);
    }
}
