package com.spotifyclone.spotify;

import com.spotifyclone.config.AppProperties;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class SpotifyAuthService {
    public static final String TOKEN_SESSION_KEY = "SPOTIFY_TOKEN";
    public static final String STATE_SESSION_KEY = "SPOTIFY_AUTH_STATE";

    private final AppProperties appProperties;
    private final WebClient accountsClient;

    public SpotifyAuthService(AppProperties appProperties, WebClient.Builder webClientBuilder) {
        this.appProperties = appProperties;
        this.accountsClient = webClientBuilder.baseUrl("https://accounts.spotify.com").build();
    }

    public String createState() {
        return UUID.randomUUID().toString();
    }

    public URI buildAuthorizeUri(String state) {
        var spotify = appProperties.getSpotify();
        return UriComponentsBuilder.fromUriString("https://accounts.spotify.com/authorize")
            .queryParam("client_id", spotify.getClientId())
            .queryParam("response_type", "code")
            .queryParam("redirect_uri", spotify.getRedirectUri())
            .queryParam("scope", String.join(" ", spotify.getScopes()))
            .queryParam("state", state)
            .build()
            .toUri();
    }

    public SpotifyToken exchangeCode(String code) {
        var spotify = appProperties.getSpotify();
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "authorization_code");
        form.add("code", code);
        form.add("redirect_uri", spotify.getRedirectUri());

        return accountsClient.post()
            .uri("/api/token")
            .header("Authorization", basicAuthHeader())
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(BodyInserters.fromFormData(form))
            .retrieve()
            .bodyToMono(SpotifyToken.class)
            .block();
    }

    public SpotifyToken refresh(SpotifyToken token) {
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "refresh_token");
        form.add("refresh_token", token.getRefreshToken());

        SpotifyToken refreshed = accountsClient.post()
            .uri("/api/token")
            .header("Authorization", basicAuthHeader())
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(BodyInserters.fromFormData(form))
            .retrieve()
            .bodyToMono(SpotifyToken.class)
            .block();

        if (refreshed != null && refreshed.getRefreshToken() == null) {
            refreshed.setRefreshToken(token.getRefreshToken());
        }
        return refreshed;
    }

    public Map<String, Object> publicStatus(SpotifyToken token) {
        return Map.of(
            "authenticated", token != null,
            "expiresAt", token != null ? token.getExpiresAt() : ""
        );
    }

    private String basicAuthHeader() {
        var spotify = appProperties.getSpotify();
        String value = spotify.getClientId() + ":" + spotify.getClientSecret();
        return "Basic " + Base64.getEncoder().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }
}
