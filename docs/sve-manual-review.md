# Evidence-backed manual review

Sponsor Intelligence now includes a separate **Needs manual verification** section. It shows incomplete opportunities only when an approved company identity and an accepted public official source support substantive sponsorship facts. Search snippets, source-only placeholders, private confirmation documents and rejected records are excluded. Complete retained reports remain in Ready for Review.

Eligibility evidence coverage is separate from evidence confidence:
- U.S. university applicability: 35 points.
- Student-team eligibility: 35 points.
- Engineering relevance: 20 points.
- Documented eligibility requirements: 10 points.

Unknown criteria earn no points. Explicit geographic exclusion yields zero and is labelled. Conflicting geographic evidence is labelled and earns no geography points. This measures evidence coverage, not the probability of receiving sponsorship or a specific team's eligibility. Source excerpts, retrieval dates, benefits, application information and unresolved mandatory checks are shown.

Partial reports cannot be accepted/published, do not satisfy First Five, and do not trigger completed-report email notifications. Existing research and spending limits continue. No migrations or new services were required.

Validation: five targeted Worker tests passed, including private-evidence exclusion and blocked partial acceptance; 15 website tests, both TypeScript checks, production build and Worker dry-runs passed. Desktop and mobile isolated browser tests against the deployed frontend passed with a mocked founder response, checking the section, percentage, source link, no Accept button and no horizontal overflow. Website/account/admin-route availability and anonymous authorization were checked separately.

Deployed backend version: a82890b0-98e0-472f-99db-29666c3eab53. Main website asset deployment: 3002c6d7-9db0-49a1-a1d1-4e891808e1bf. Existing main Worker code, authentication settings, domain settings and bindings were preserved; only its assets were changed. The research Worker retains its existing bindings and secrets.
