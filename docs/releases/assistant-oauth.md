# Assistant OAuth connections

Owners register a client and its exact callback in Account → Connect my assistant. Public clients use S256 PKCE. Clients with a secret also authenticate at the token endpoint. The account owner reviews the destination and permissions before granting access. Authorization codes expire after five minutes. Access tokens last at most one hour and rotated refresh tokens can renew access for up to one year. Removing the client immediately revokes its tokens. Manual keys and other clients remain independent.

Both discovery documents use the configured public application origin. A callback mismatch, unknown client, stale approval, or missing sign-in browser cookie requires restarting authorization in the registered client. No hosted OAuth provider or additional account secret is required. To roll back the web client, redeploy its prior revision and retain the forward-only database migration.
