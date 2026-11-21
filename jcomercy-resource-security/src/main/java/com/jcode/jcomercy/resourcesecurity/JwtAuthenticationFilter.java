package com.jcode.jcomercy.resourcesecurity;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtTokenService tokenService;

    public JwtAuthenticationFilter(JwtTokenService tokenService) {
        this.tokenService = tokenService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var authorization = request.getHeader("Authorization");
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            log.debug("Petición sin JWT method={} uri={}", request.getMethod(), request.getRequestURI());
        } else {
            try {
                Claims claims = tokenService.parse(authorization.substring(7));
                var authentication = JwtTokenService.toAuthentication(claims);
                if (authentication != null) {
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.info("JWT validado method={} uri={} subject={} companies={} branches={} permissions={}",
                            request.getMethod(), request.getRequestURI(), claims.getSubject(),
                            JwtContext.claimValues(claims.get("companyIds")).size(),
                            JwtContext.claimValues(claims.get("branchIds")).size(),
                            authentication.getAuthorities().size());
                } else {
                    log.warn("JWT rechazado: subject vacío method={} uri={}", request.getMethod(), request.getRequestURI());
                }
            } catch (RuntimeException exception) {
                log.warn("JWT inválido method={} uri={} reason={}", request.getMethod(), request.getRequestURI(),
                        exception.getMessage());
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}
