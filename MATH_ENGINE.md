# Mathematics engine

## Numeric representation

`Rational` stores a normalised pair of arbitrary-precision `bigint` values. Integer and decimal literals enter as exact base-10 rationals. Addition, subtraction, multiplication, division and bounded integer powers preserve that representation. This is why `0.1 + 0.2` is exactly `3/10`, not a binary floating-point approximation.

`Scalar` combines the optional exact representation with an 80-digit `Decimal`. Irrational and transcendental operations intentionally drop the rational marker. Display precision is independent from calculation precision.

## Grammar

Supported primitives are numeric literals (including `0x`, `0b`, `0o` integers), named values, calls, parentheses, unary signs, factorial, percentage, angle suffixes and `+ - * / % ^`. Powers associate right-to-left. Unary minus binds below exponentiation, so `-2^2` means `-(2^2)`.

The only names available during evaluation are registered constants, registered functions, ANS and workspace variables. User text cannot reach JavaScript objects, the DOM, storage, cookies, network primitives or the Worker environment.

## Exactness policy

- Exact rational results remain exact and expose a fraction representation.
- Decimal input does not enter IEEE-754 arithmetic.
- Irrational values are shown as precision decimals; AFRICALC never invents an “exact” fraction for them.
- Display rounding uses half-even rules and never modifies the stored result.
- Statistical sample and population formulae are separately labelled.
- Temperature conversion uses affine transformations.

## Honest bounds

- Input: 4,096 characters and 1,024 tokens
- AST nesting: 64 levels
- Factorial: `0!` through `5000!`
- Exponent magnitude: 100,000; exact integer exponent: 10,000
- Variables: 100
- Dataset: 10,000 values
- Programmer integers: 256 bits; shifts: 0–255
- Graph samples: maximum 2,400 per series

Errors use stable categories: syntax, incomplete expression, domain, division by zero, bounds and unknown name. Stack traces are never displayed.

## Equation scope

The v1 solver accepts deterministic one-variable linear and quadratic polynomial terms. It is not a symbolic algebra system. Quadratic complex roots are represented explicitly as real and imaginary decimal parts.
