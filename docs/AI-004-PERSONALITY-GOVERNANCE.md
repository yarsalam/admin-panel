# AI-004 — Admin governance boundary

The Admin Panel must not let an operator grant a user's Matching consent or manually promote a personality estimate to Tier C.

## Authority boundaries

- Users grant and revoke Matching consent themselves through the authenticated mobile/API flow.
- Text-analysis consent and Matching consent are separate permissions.
- Tier-C validation is an independent scientific/release decision, not an administrative user-profile setting.
- A validation record must reference an approved evidence package for the exact source/model version and all five OCEAN dimensions.
- The current text-derived estimate is uncalibrated and must remain excluded from Matching.

## Future read-only administration

If a personality governance screen is added, it may display source, validation-record reference, validated dimensions, policy version, consent status, and timestamps. It must not expose controls that set tier=C, status=validated, or enable consent on behalf of a user.

No personality governance UI is added in this change set: the existing Admin Panel has no personality validation workflow, and inventing an admin override would weaken the consent and scientific-validation boundary.
