# Package 7 — Admin image review configuration

The Safety image-review proxy signs Backend requests with the Admin actor identity.

Set `ADMIN_ACTOR_HMAC_SECRET` in the Admin Panel server environment and in the Backend environment to the **same random secret**, at least 32 characters long. Do not commit the real value or expose it to browser code.

The Backend variable is also documented in `mobApp/.env.example`. The Admin Panel variable is read only by its server-side `UserApiClientService`; it is never sent to the browser. If the variable is missing, too short, or different between services, image list/preview/approve/reject/requeue requests fail closed.

The Admin Panel continues to authenticate each operator with its JWT. The server signs the verified Admin user ID, request method, exact Backend path, timestamp, one-time nonce, and request-body hash. The Backend validates the signature and rejects replayed or expired nonces.
