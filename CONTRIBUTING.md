# Contributing

AFRICALC welcomes focused issues and pull requests.

1. Describe the behavioural contract being changed.
2. Keep maths and value transformations independent from DOM, persistence and network code.
3. Add regression tests before or with every mathematical fix.
4. Keep input limits and explicit errors intact.
5. Run `npm run qa`.
6. Make one coherent commit with an imperative message.

Do not add dynamic expression execution, hidden telemetry, silent rounding or a dependency that couples UI code directly to a third-party maths API. New units need category, symbol, factor/offset, provenance and round-trip tests. Visual work must be checked in Midnight and Daylight themes, at 360 px and desktop widths, with keyboard focus visible.
