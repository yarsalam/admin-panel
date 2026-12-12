# AI-004 — Admin governance boundary

The Admin Panel must not let an operator grant a user's Matching consent, alter a user's consent state, or manually promote a personality estimate to Tier C.

## Authority boundaries

- Users grant and revoke Matching consent themselves through the authenticated mobile/API flow.
- Text-analysis consent and Matching consent are separate permissions.
- Tier-C validation is an independent scientific/release decision, not an administrative user-profile setting.
- An administrator may not create or edit a validation record to make a source eligible.
- The current text-derived estimate is uncalibrated and must remain excluded from Matching.

## Validation evidence contract

A Tier-C validation record must identify the exact source and source/model version, a nonempty validation-record ID, and all five OCEAN dimensions. For each dimension, the backend eligibility contract currently requires references to:

- Reliability report
- Benchmark-agreement report
- Calibration report
- Fairness review
- Independent evaluation
- Matching-specific incremental-impact report

These fields are evidence references, not proof by themselves. A reference being present in application metadata does not establish that a report is authentic, methodologically sound, independently reviewed, or scientifically sufficient. Approval and verification must occur through an independent validation process outside ordinary user-profile administration.

## Future read-only administration

If a personality governance screen is added, it may display source, exact source/model version, validation-record reference, validated dimensions, evidence-reference identifiers, policy version, user consent status, and relevant timestamps.

The screen must be read-only with respect to scientific validation and user consent. It must not expose controls that set `tier=C`, `status=validated`, change evidence references, or enable/revoke consent on behalf of a user. Access to evidence details should be role-restricted and audited; sensitive assessment content should not be exposed merely because an operator can view user profiles.

## Current scope

No personality governance UI or override endpoint is added in this change set. The existing Admin Panel has no personality validation workflow, and inventing an admin override would weaken the consent and scientific-validation boundary. This document defines a governance constraint, not a functioning evidence-review or scientific-validation system.
