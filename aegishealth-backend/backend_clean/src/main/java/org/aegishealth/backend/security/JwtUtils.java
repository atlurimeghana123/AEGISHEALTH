package org.aegishealth.backend.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.Key;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;
import java.util.Set;
import java.util.stream.Stream;

@Component
public class JwtUtils {

    @Value("${aegis.jwt.secret}")
    private String jwtSecret;

    @Value("${aegis.jwt.expiration-ms}")
    private long jwtExpirationMs;

    private final Environment environment;

    public JwtUtils(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validateSecret() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            if (isProductionProfile()) {
                throw new IllegalStateException("AEGIS_JWT_SECRET must be configured in production");
            }
            jwtSecret = loadOrCreateLocalSecret();
        }
        if (jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("AEGIS_JWT_SECRET must contain at least 32 bytes");
        }
    }

    private boolean isProductionProfile() {
        return Stream.of(environment.getActiveProfiles())
                .anyMatch(profile -> Set.of("prod", "production").contains(profile.toLowerCase()));
    }

    private String loadOrCreateLocalSecret() {
        Path secretFile = Path.of(System.getProperty("user.home"), ".aegishealth", "jwt.secret");
        try {
            Files.createDirectories(secretFile.getParent());
            if (Files.exists(secretFile)) {
                String storedSecret = Files.readString(secretFile, StandardCharsets.UTF_8).trim();
                if (!storedSecret.isBlank()) {
                    return storedSecret;
                }
            }

            byte[] secretBytes = new byte[32];
            new SecureRandom().nextBytes(secretBytes);
            String generatedSecret = Base64.getUrlEncoder().withoutPadding().encodeToString(secretBytes);
            try {
                Files.writeString(
                        secretFile,
                        generatedSecret,
                        StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE_NEW,
                        StandardOpenOption.WRITE
                );
                return generatedSecret;
            } catch (java.nio.file.FileAlreadyExistsException race) {
                String storedSecret = Files.readString(secretFile, StandardCharsets.UTF_8).trim();
                if (!storedSecret.isBlank()) {
                    return storedSecret;
                }
                throw race;
            }
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Could not load or create the local JWT secret at " + secretFile, exception);
        }
    }

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateJwtToken(String email, String role, Long userId, String hospitalId) {
        return Jwts.builder()
                .setSubject(email)
                .claim("role", role)
                .claim("userId", userId)
                .claim("hospitalId", hospitalId)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public String getEmailFromJwtToken(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody()
                .getSubject();
    }

    public String getRoleFromJwtToken(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
        return claims.get("role", String.class);
    }

    public String getHospitalIdFromJwtToken(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
        return claims.get("hospitalId", String.class);
    }

    public boolean validateJwtToken(String authToken) {
        try {
            Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(authToken);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
