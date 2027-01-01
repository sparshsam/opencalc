# Mathematical engine specification

The engine is the product's core. Everything it claims is covered by tests:
behavioural tests, property-based tests, independent Python reference values, and audit
regressions.

## Representation

- **decimal.js 10.6.0** with global precision **34 significant digits** (decimal128
  scale) and `ROUND_HALF_UP`.
- JavaScript floating point is never used for user-visible results.
- Constants: `π = Decimal.acos(-1)` at 34 digits; `e = Decimal.exp(1)`.

## Precision and rounding policy

| Stage         | Rule                                                                                   |
| ------------- | -------------------------------------------------------------------------------------- |
| Working       | 34 significant digits, ROUND_HALF_UP                                                   |
| Display       | 15 significant digits, ROUND_HALF_UP, trailing zeros trimmed                           |
| Notation      | fixed for decimal exponent −6 … 20; scientific for ≥ 21 or ≤ −7                        |
| Negative zero | never displayed (`-0` → `0`)                                                           |
| Minus glyph   | typographic `−` (U+2212) in display; ASCII `-` in `plain`                              |
| Reuse         | `plain` (15-digit rounded) is what history stores, copying yields and inserting reuses |

`formatValue` returns `{ display, plain }`. `display` may contain grouping (`none`,
`space`, `comma`), a decimal comma and the typographic minus; `plain` is canonical
machine-readable text with a dot decimal and no grouping. Round-tripping `plain` back
through `calculateText` always reproduces the same value and display (property test).

Turning `plain` into the reused answer is deliberate: what is displayed is what is
reused. Internal precision is 34 digits only during evaluation.

## Grammar

```
expression := term (("+" | "-") term)*
term       := unary (("*" | "/" | "mod") unary)*
unary      := ("-" | "−") unary | power
power      := postfix (("^" | "root") unary)?        // right-associative
postfix    := primary ("%" | "!" | "²" | "³" | "⁻¹")*
primary    := number | constant | "(" expression ")" | function ["("] operand
```

- Functions bind tighter than binary operators (`sin 30 + 1 = sin(30) + 1` for pasted
  text). The keypad inserts an explicit `(` so the parenthesised form is used.
- A missing closing parenthesis at end of input is completed automatically.
- `root` is written `index ʸ√ radicand` (`3 ʸ√ 27 = 3`).
- `-2^2 = −4`; `2^3^2 = 512`; `(-2)^2 = 4`.
- Implicit multiplication: `2π`, `2(3+4)`, `(2)(3)`, `2√9`, `2sin(30)`, `2³(4)`.
- Scientific input: `1e5`, `2.5e-3`, `4E+2`.

## Percentages (contextual)

The rule applies when the **right operand of a binary operator is a percent value**:

| Expression                      | Meaning       |
| ------------------------------- | ------------- |
| `A + B%`                        | `A + A·B/100` |
| `A − B%`                        | `A − A·B/100` |
| `A × B%`                        | `A · B/100`   |
| `A ÷ B%`                        | `A ÷ (B/100)` |
| `B%` alone or left of `+ − × ÷` | `B/100`       |

Percent propagates through unary minus (`200 + -10% = 180`) and respects parentheses
(`100 + (200 + 10%) = 320`). Repeated equals repeats the contextual percentage against
the new left-hand side (`200 + 10% = 220`, `=` → `242`).

## Rounding-error propagation

Every AST node evaluates to `{ value, percent, error }` where `error` is a first-order
absolute bound on accumulated rounding error.

- Numeric literals are exact: `error = 0`.
- Constants and transcendental functions carry `|value|·10⁻³²` (plus derivative-based
  propagation of argument error, e.g. `1/cos²` amplification for `tan`).
- Multiplication/division/exponents add relative floors proportional to result
  magnitude.
- **Addition and subtraction** add operand errors. If both operands are exact and the
  result round-trips (`(a+b)−a = b`, `(a+b)−b = a`, or the subtraction equivalents), the
  operation needed no rounding and the result carries **zero** error. Otherwise a
  cancellation floor `max(|a|, |b|)·10⁻³²` is added.
- Percentage scaling contributes its own relative floor because it is a rounded
  multiplication/division.
- At the root, if `|value| ≤ error` the result is normalised to exactly `0`.

Consequences (all regression-tested in `tests/audit.test.ts`):

| Expression        | Result                 | Why                                          |
| ----------------- | ---------------------- | -------------------------------------------- |
| `1 ÷ 3 × 3 − 1`   | `0`                    | inexact operand noise within its bound       |
| `(√2)² − 2`       | `0`                    | irrational rounding noise                    |
| `π × 2 ÷ 2 − π`   | `0`                    | constant error bound                         |
| `1e33 + 1 − 1e33` | `1`                    | exact operands, exact result — no floor      |
| `1 ÷ 10^30`       | `1e-30`                | legitimate small result, far above its bound |
| `sin(1e-20)`      | `1.74532925199433e-22` | legitimate small result preserved            |

**Audit findings fixed during the takeover:**

1. The cancellation floor was previously applied unconditionally, zeroing exact results
   such as `1e33 + 1 − 1e33`. Fixed with the exactness round-trip check.
2. Percentage scaling could claim exactness while rounding; it now always contributes a
   relative floor.
3. Negative scientific results rendered with an ASCII hyphen (`-1e+21`); display now
   uses `−1e+21` while `plain` stays `-1e+21`.

**Hard floor:** `absoluteFallback` adds `10⁻³²⁰⁰` so results below that magnitude are
treated as zero. This mirrors subnormal underflow policy and is documented as a
limitation.

## Functions

| Function            | Domain / behaviour                                                                |
| ------------------- | --------------------------------------------------------------------------------- |
| `sin`, `cos`, `tan` | Current angle unit (deg/rad). `tan` throws a domain error when `                  | cos  | < 1e-25` (odd multiples of 90°) |
| `asin`, `acos`      | Argument in `[−1, 1]`, returned in current angle unit                             |
| `atan`              | All reals, current angle unit                                                     |
| `ln`, `log`         | Argument `> 0`                                                                    |
| `exp`               | Argument `≤ 10⁹` guard; overflow reported as too-large                            |
| `√`                 | Argument `≥ 0`                                                                    |
| `∛`                 | All reals (negative roots are negative)                                           |
| `abs`               | Exact                                                                             |
| `n!`                | Whole numbers `0 … 1000`                                                          |
| `x⁻¹`               | Non-zero argument                                                                 |
| `xʸ`                | `0^0 = 1`; negative base requires an integer exponent; guards `                   | base | >1 ∧                            | exp | >10⁶` and overflow |
| `ʸ√`                | Index non-zero; negative radicand requires an odd integer index; tiny index guard |

## Errors

Stable codes: `syntax`, `division-by-zero`, `domain`, `factorial-domain`, `too-large`,
`too-long`, `empty`. Each carries a plain-language message (see `src/engine/errors.ts`).
Errors never mutate the expression; the next input or Clear recovers.

## Bounds and resource safety

- Expression text: 512 characters. Tokens: 256. Parser depth: 64.
- A single entered number: 16 digits. Input text is tokenised as data; there is no
  `eval`, `new Function` or dynamic import of user input.
- The parser is linear in tokens with recursion capped at depth 64.
- `factorial` loops at most 1000 iterations. `tan` poles, overflow and underflow are
  pre-checked so extreme input fails fast with an error rather than allocating.

## Repeated equals

`calculateTokens` returns a `RepeatOperation` for the lowest-precedence binary operation
at the top level (with its full right operand). `repeatOperation` applies it to the new
left value, including contextual percentages. Atomic expressions (`√9`) have no repeat.

## Guarantees and limitations

**Guaranteed:** exact decimal arithmetic for finite decimal inputs within 34 digits;
documented precedence/associativity; typed errors; deterministic output; no floating
point artefacts.

**Limitations (by design or precision):**

- `(-8)^(1/3)` is a domain error; use `3 ʸ√ -8`.
- `0^0` is 1 (calculator convention).
- Results that need more than 34 significant digits are rounded once, then again for
  display; exactness beyond 34 digits is not claimed.
- Values smaller than `10⁻³²⁰⁰` normalise to zero.
- Reused answers are 15-digit rounded values.
- `mod` truncates toward zero like decimal.js (`-7 mod 3 = −1`).
- Display rounding of `.5` ties is half-away-from-zero at the 15th significant digit.
