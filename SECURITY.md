# Security policy

## Supported version

AFRICALC 1.x receives security fixes.

## Reporting

Please report a vulnerability privately through the repository's GitHub Security Advisory interface. Include reproduction steps, impact and the affected version. Do not include secrets or private calculation history.

## Security model

- The expression language has a closed grammar and explicit function registry.
- User expressions are never executed as JavaScript.
- Calculations have length, depth, token, factorial, exponent, dataset, graph and integer bounds.
- Core data stays in browser storage and no analytics SDK is included.
- CI secrets are referenced only by name and are never bundled into the application.
- The service worker caches same-origin GET responses only.

AFRICALC is not a certified safety or financial instrument. Correctness bugs are treated seriously even when they are not security vulnerabilities.
