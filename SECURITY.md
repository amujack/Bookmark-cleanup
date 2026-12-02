# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 1.0.x | Yes |
| < 1.0 | Not released |

## Reporting a vulnerability

Email **support@mynav.top** with a description and, if possible, reproduction steps. Please **do not open a public issue** for anything that could be exploited before a fix ships.

Useful in the report:

- Extension version (`chrome://extensions` shows it) and browser version
- What the attacker gains — data exfiltration, bookmark tampering, permission escalation, code execution
- Whether the optional host permission was granted at the time

Expect an initial reply within 5 working days. If the issue is confirmed, a fix and a patched release follow, and the report is credited unless you prefer otherwise.

## Scope

In scope:

- Bypassing the write-back confirmation, or causing bookmark loss without a successful backup
- Reading bookmarks or page content without the permission the user granted
- Escaping the iframe sandbox used for page previews
- Prompt injection or XSS through bookmark titles, folder names, or imported `.html` files

Out of scope:

- Issues that require an already-compromised browser profile or a malicious extension with equivalent permissions
- Sites refusing to be framed — that is expected behaviour, not a defect
- The absence of a Chrome Web Store listing during review

## Design notes that matter for triage

- Host permissions are optional and never granted at install time.
- The preview iframe is sandboxed with `allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox`, and is only mounted when the target's response headers permit framing. The `allow-scripts` + `allow-same-origin` pair is a known way to drop a sandbox, but only for same-origin documents — previews are always cross-origin, so it does not apply here.
- Imported `.html` files are parsed with `DOMParser`; bookmark titles are taken from `textContent` and written back as text. The only `innerHTML` assignments in the codebase either clear a node or inject static strings from the locale files.
- The optional host permission is read-only in intent: it is used for `fetch` of the page itself, not to inject scripts into tabs.
