# Architecture

## Boundaries

AFRICALC is a static, local-first application. Core mathematics executes in framework-independent TypeScript. The interface owns DOM events; storage owns browser persistence; graph rendering owns Canvas state. None of those concerns enter the expression engine.

The dependency direction is one-way:

```text
UI ──→ calculation façades ──→ parser/evaluator/value types
 │                │
 ├──→ storage     └──→ decimal.js adapter
 └──→ graph sampler ──→ evaluator
```

## Calculation pipeline

1. Input is length-limited and tokenised into an explicit closed token set.
2. A Pratt parser builds an internal AST with a depth limit.
3. Evaluation transforms `Scalar` values in an explicit context containing settings, variables and ANS.
4. Exact values remain `Rational` where the operation permits; transcendental work moves to `Decimal`.
5. Formatting is a separate projection and cannot mutate the value.
6. Only formatted text reaches the DOM.

## Application state

The controller keeps transient interaction state. Versioned local storage retains preferences, calculation history, named memories and opt-in variables. Corrupt or unavailable storage degrades to defaults without stopping calculation.

## Cloud boundary

Cloudflare serves immutable built assets and the SPA fallback. No core expression, variable, history or setting is sent to a server. V1 deliberately has no D1, R2, Durable Objects, Queues or AI dependency.

## Performance

Vite produces a small application chunk and a separately cacheable maths chunk. Graph sampling is bounded from 240 to 2,400 samples per series. Factorials, exponents, parser depth, token count, input length, variables, history, datasets and integer width are bounded.
