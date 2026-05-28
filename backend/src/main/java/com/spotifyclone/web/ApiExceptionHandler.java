package com.spotifyclone.web;

import com.spotifyclone.spotify.SpotifyAuthenticationException;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(SpotifyAuthenticationException.class)
    public ResponseEntity<Map<String, String>> unauthenticated(SpotifyAuthenticationException exception) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(WebClientResponseException.class)
    public ResponseEntity<Map<String, String>> spotifyError(WebClientResponseException exception) {
        return ResponseEntity.status(exception.getStatusCode())
            .body(Map.of("message", "Spotify API error", "details", exception.getResponseBodyAsString()));
    }
}
