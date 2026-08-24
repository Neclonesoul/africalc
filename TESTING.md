# Testing

## Commands

```bash
npm ci
npm run typecheck
npm test
npm run build
```

`npm run qa` runs the complete validation sequence. Tests cover precedence, signs, parentheses, exact decimal/rational arithmetic, big factorials, roots, logarithms, trigonometry in three angle modes, variables, bounds, unit dimensions, affine temperature conversion, round trips, statistics, finance, VAT configuration, integer bases/bit operations, polynomial roots and algebraic identities.

## Manual responsive matrix

Inspect calculator, long result, history and graph views at 360×800, 390×844, 412×915, 768×1024, 1280×800 and 1440×900. Also verify landscape mobile, keyboard-only navigation, visible focus, reduced motion and all four themes.

## Offline acceptance

1. Run a production build and serve `dist` over HTTP.
2. Load once while online and wait for service-worker activation.
3. Reload once to place hashed build assets in the runtime cache.
4. Disable the network and reload.
5. Calculate `sin(30)`, convert `120 km/h` to `m/s`, open History and plot `sin(x)`.

All four operations must succeed. In development mode the service worker is intentionally not registered, which avoids stale development bundles.

## Release gate

CI uses `npm ci`, strict TypeScript, Vitest and a production Vite build. Production deployment is a separate workflow triggered only after successful CI on `main`, and checks out the exact SHA that passed.
