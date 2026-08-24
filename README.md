# AFRICALC

![AFRICALC mathematical workstation](public/hero.svg)

**An African-built mathematical workstation for the web.** AFRICALC combines a constrained, tested calculation engine with an African retro-futurist instrument interface. It is local-first, keyboard-ready, installable and fully useful offline.

[![version](https://img.shields.io/badge/version-1.0.0-f2ad3f)](CHANGELOG.md) [![tests](https://img.shields.io/badge/tests-49%20passing-52f2d0)](TESTING.md) [![license](https://img.shields.io/badge/license-MIT-c455d8)](LICENSE)

## Capabilities

- Standard and scientific arithmetic with exact rationals, arbitrary-precision integers and high-precision decimals
- Degrees, radians and gradians; trigonometric, inverse, hyperbolic, logarithmic and root functions
- Engineering/scientific/fraction/percent formatting and configurable significant digits
- 55+ calibrated unit definitions across length, area, volume, mass, time, speed, temperature, pressure, electrical and other categories
- Statistics with explicit sample and population results
- Compound/simple interest, loans, CAGR, margin, markup, discount and configurable VAT helpers
- 256-bit programmer bench with binary/octal/decimal/hex views and bit operations
- Deterministic linear/quadratic solver including complex quadratic roots
- Offline Canvas 2D plotting with multiple functions, pan, zoom and discontinuity guards
- Variables, ANS, classic memory, named memories, local history, favourites, terminal mode and calculator tape
- Four accessible themes: Midnight, Phosphor, Amber Terminal and Daylight

No expression is passed to `eval()` or `new Function()`. Core calculations do not leave the device.

## Quick start

Requires Node.js 22 or newer on a supported Linux/macOS/Windows environment.

```bash
npm ci
npm test
npm run build
npm run dev
```

Android/Termux is the repository-control environment, not the Cloudflare runtime. Use Termux for editing, Git and GitHub CLI. The included Linux CI runner performs validation, the Vite build and Wrangler deployment; it does not require Android to execute `workerd`.

## Mathematical examples

| Input | Result |
|---|---:|
| `0.1 + 0.2` | `0.3` |
| `sqrt(2)` | high-precision decimal |
| `sin(45°)^2 + cos(45°)^2` | `1` |
| `100!` | exact 158-digit integer |
| `1/3 + 1/6` | `1/2` |
| `120 km/h in m/s` | `33.333333… m/s` |
| `250 kPa in bar` | `2.5 bar` |
| `15% of 840` | `126` |
| `mean(4,8,15,16,23,42)` | `18` |
| `x² - 5x + 6 = 0` | `x = 2, 3` |
| programmer input `0xCAFE` | `51966` |

## Keyboard controls

The editable expression field accepts ordinary calculator syntax. `Enter` calculates, `Shift+Enter` adds a line, `Escape` clears, and normal cursor/selection/editing controls work. Outside an input, digits, `. + - * / % ^ ( )`, Enter, Backspace and Escape control the calculator directly.

Functions use explicit names: `sqrt`, `cbrt`, `root`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `ln`, `log`, `log2`, `logn`, `exp`, `abs`, `floor`, `ceil`, `round`, `min`, `max`, `fact`.

## Architecture

```text
input → lexer → Pratt parser → typed AST → evaluator → Scalar → formatter → display
```

The maths modules have no DOM, storage or network dependency. UI, Canvas rendering and persistence live at the edges. `decimal.js` is the only runtime dependency and is wrapped by AFRICALC's `Scalar` value type. See [ARCHITECTURE.md](ARCHITECTURE.md) and [MATH_ENGINE.md](MATH_ENGINE.md).

## PWA and privacy

The production service worker caches the shell and every successfully loaded same-origin resource. After the first load, arithmetic, conversions, constants, history, tools and graphing remain available offline. Settings, variables (opt-in), history and memories are stored locally. There are no accounts, analytics or calculation APIs.

## Cloudflare deployment

`wrangler.jsonc` deploys `./dist` as a Cloudflare Worker static-assets application. Add these repository secrets:

- `CLOUDFLARE_API_TOKEN` — a dedicated token scoped to deploy Workers
- `CLOUDFLARE_ACCOUNT_ID` — the account identifier

Push to `main`. `CI` validates the exact commit; `Deploy production` checks out that tested SHA and deploys only after CI succeeds. Local Wrangler execution on Android is unnecessary.

## Repository map

```text
src/math/       parser, value system and specialist calculation modules
src/graph/      safe sampler and Canvas renderer
src/lib/        local persistence, settings and tactile enhancement
src/main.ts     application shell and interaction controller
public/         manifest, service worker, icons and release artwork
tests/          deterministic and property-style tests
.github/        validation and production deployment workflows
```

## Quality and contribution

Run `npm run qa` before proposing a change. Mathematical behaviour is a compatibility contract: semantic changes require tests and documentation. See [CONTRIBUTING.md](CONTRIBUTING.md), [TESTING.md](TESTING.md) and [SECURITY.md](SECURITY.md).

## Licence

MIT © 2026 AFRICALC contributors.
