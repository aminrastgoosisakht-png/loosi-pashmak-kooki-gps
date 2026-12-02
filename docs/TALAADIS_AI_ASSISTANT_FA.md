# TALAADIS Assistant — implementation plan

## Preview implementation (v1.0.5)
- Assistant panel added to website preview and Android offline WebView.
- Customer mode answers basic questions about services, courses, prices, address, and booking flow using approved demo facts.
- Manager mode recognizes limited Persian commands for temporary discounts and closure ranges.
- Manager actions are previewed and require an explicit confirmation click.
- Demo settings are stored only in browser localStorage on that device. No server, customer message delivery, booking lockout, or shared website/app sync is active in this preview.
- Speech input uses browser Web Speech API when available; it may require microphone permission and network connectivity. Text entry remains available.
- This is a local rule-based intent parser, not a connected generative AI model. No API key is embedded in the app.

## Production architecture required
1. Owner authentication and role-based authorization.
2. Shared API + database as the single source of truth for website and Android app.
3. LLM intent extraction into a strict JSON action schema; model must never write to the database directly.
4. Server-side validation of dates, percentage bounds, eligible services, existing bookings, and time zones.
5. Confirmation token from the authenticated owner before executing consequential actions.
6. Audited execution, idempotency keys, revision history, and rollback.
7. Scheduled expiry worker for promotions and closure windows; notification workflow for customers with existing bookings.
8. Privacy review and provider terms review before sending customer data to any AI service.

## Free-first deployment
- Keep the client usable without AI provider credentials using deterministic local commands and typed input.
- Add a server-side provider adapter only after a free-tier provider is selected and its current quota, data retention, and commercial terms are checked.
- Never put a provider secret/API key in HTML or APK.
