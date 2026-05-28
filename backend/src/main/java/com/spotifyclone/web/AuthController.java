package com.spotifyclone.web;

import com.spotifyclone.config.AppProperties;
import com.spotifyclone.spotify.SpotifyAuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final SpotifyAuthService spotifyAuthService;
    private final AppProperties appProperties;

    public AuthController(SpotifyAuthService spotifyAuthService, AppProperties appProperties) {
        this.spotifyAuthService = spotifyAuthService;
        this.appProperties = appProperties;
    }

    @GetMapping("/login")
    public void login(HttpSession session, HttpServletResponse response) throws IOException {
        String state = spotifyAuthService.createState();
        session.setAttribute(SpotifyAuthService.STATE_SESSION_KEY, state);
        response.sendRedirect(spotifyAuthService.buildAuthorizeUri(state).toString());
    }

    @GetMapping("/callback")
    public void callback(
        @RequestParam String code,
        @RequestParam String state,
        HttpSession session,
        HttpServletResponse response
    ) throws IOException {
        String expectedState = (String) session.getAttribute(SpotifyAuthService.STATE_SESSION_KEY);
        if (expectedState == null || !expectedState.equals(state)) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid Spotify auth state.");
            return;
        }

        session.setAttribute(SpotifyAuthService.TOKEN_SESSION_KEY, spotifyAuthService.exchangeCode(code));
        session.removeAttribute(SpotifyAuthService.STATE_SESSION_KEY);
        response.sendRedirect(appProperties.getFrontendUrl());
    }

    @DeleteMapping("/logout")
    public ResponseEntity<Void> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.noContent().build();
    }
}
