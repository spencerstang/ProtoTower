# WHOOP trust boundary

The owner-only pilot requires valid HTTPS runtime configuration, a live verified
Auth user and operator enrollment. Consent starts with a same-origin action.
An encrypted, host-only, Secure, HttpOnly, SameSite=Lax cookie binds a random
state to the owner and current database version for ten minutes. Consume the
cookie on callback. Only exchange a matching code after claiming that version.
Keep authorization query parameters out of infrastructure logs.

A private forced-RLS table holds one enrolled account. Authenticated RPCs return
only that owner's version and opaque ciphertext and serialize connection changes
with a 30-second lease. Direct table access is denied. The server binds the
AES-256-GCM envelope to purpose and owner. A user can invalidate their own
encrypted settings via a malformed RPC write. Treat failed authentication of
ciphertext as unavailable and follow the recovery procedure. Neither a service
key nor a provider token reaches the page. Revoke before rotating the key.

The app fetches readings over HTTPS for a private no-store response. Only selected
measures appear. Reading history remains at WHOOP. Account deletion cascades
through the enrollment. Credentials and settings may remain in the normal
temporary backup cycle. Disconnect revokes access and erases the active envelope
even on provider failure, with a warning to revoke directly if needed.

Review [WHOOP API terms](https://developer.whoop.com/api-terms-of-use/) before
activation. Escalate suspected unauthorized processing immediately to the privacy
owner. Follow the incident plan and WHOOP's notification requirement within
48 hours of discovery. Publish no readings or identifiers in incident notes.
