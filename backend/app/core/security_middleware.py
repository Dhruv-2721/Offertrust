import time
from typing import Dict, Tuple
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        # Defense-in-depth security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
        return response

class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, max_requests: int = 100, window_seconds: int = 60):
        super().__init__(app)
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.clients: Dict[str, Tuple[int, float]] = {}

    async def dispatch(self, request: Request, call_next):
        # Exclude static assets from rate limiting
        if request.url.path.startswith("/assets") or request.url.path in ["/favicon.ico"]:
            return await call_next(request)

        # Get client IP (considering reverse proxy/cloudflare/vercel headers)
        forwarded = request.headers.get("X-Forwarded-For")
        client_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")

        now = time.time()
        count, window_start = self.clients.get(client_ip, (0, now))

        if now - window_start > self.window_seconds:
            # Reset window
            self.clients[client_ip] = (1, now)
        else:
            if count >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a minute before retrying."
                )
            self.clients[client_ip] = (count + 1, window_start)

        # Cleanup expired entries periodically to prevent memory leak
        if len(self.clients) > 1000:
            self.clients = {ip: (c, t) for ip, (c, t) in self.clients.items() if now - t <= self.window_seconds}

        return await call_next(request)
