/** Response headers for every page, server function and API route. */
export function securityHeaders(nonce: string, https: boolean): Record<string, string> {
  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'`,
      // KaTeX and React put style attributes on elements, which a nonce cannot cover.
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      // The build inlines the smallest font files.
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    ...(https && { "Strict-Transport-Security": "max-age=31536000" }),
  };
}
