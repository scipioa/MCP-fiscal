# MCP Fiscal FR

## Purpose
Open source MCP server for querying French tax law
(CGI, annexes I-IV, Book of Tax Procedures, Bofip) and simulating common tax calculations.

## Target audience
Individuals, company directors, accountants, developers.

## Stack
- Node.js + TypeScript (strict, ES2022, Node16)
- Official MCP SDK (@modelcontextprotocol/sdk)
- Legifrance auth: OAuth2 client credentials (PISTE prod)
- neverthrow (Result / ResultAsync)
- remeda (pipe, groupBy, mapValues, firstBy…)
- zod (runtime validation of API responses and MCP inputs)
- vitest (unit tests)

## Architecture
Domain-Driven Design + Clean Architecture + Hexagonal Architecture (Ports & Adapters).

### Structure
```
src/
├── domain/
│   ├── cgi/              # entities, value objects, ports (interfaces)
│   ├── bofip/
│   └── fiscal/           # simulators (IR, IS, TNS...)
├── application/
│   └── use-cases/        # one use case per MCP tool
├── adapters/             # primary adapters (driving)
│   └── mcp/              # MCP handlers → use cases
└── infrastructure/       # secondary adapters (driven)
    ├── legifrance/        # HTTP + OAuth2 PISTE implementation
    ├── bofip/             # scraping
    └── cache/             # TTL token cache

tests/                     # mirrors src/, outside source code
├── adapters/
├── application/
└── infrastructure/
```

## Paradigm
Strict **functional** programming:
- **Pure functions** exclusively in domain/ and application/
- **Systematic currying** — all multi-parameter functions are curried (dependencies/config first, data last)
- **Immutability** — no state mutation, no `let` except justified cases (cache)
- **Function composition** via `pipe` (remeda)
- **Result / ResultAsync** (neverthrow) for error handling — no try/catch, no throw
- **Arrow functions** exclusively — no `function` keyword
- No classes — types, interfaces, and factory functions (`create*`)
- Each function does one thing, max ~15 lines — extract and name beyond that
- **No ternary operators** — use if/else or early return

## Naming
- Code in English
- Domain field names that map to Legifrance API stay in French (identifiant, texteIntegral, numeroDansCode, dateVersion, etat)
- Factory functions: `create*` prefix
- Typed errors: discriminant `type` field (no `class extends Error`)

## Conventions
- No framework dependencies in domain/ and application/
- Interfaces (ports) defined in domain/, implemented in infrastructure/
- Domain knows nothing about adapters or infrastructure
- One use case = one responsibility = one MCP tool
- MCP adapters translate incoming calls to use cases
- Adapters contain no business logic
- Barrel exports (`index.ts`): only the module's public API, no implementation details
- Zod validation on all external API responses
- Sanitized error messages on MCP client side (no internal detail leaks)
- 30s timeout on all HTTP calls (`AbortSignal.timeout`)
- Tests outside src/ in tests/ (mirrors src/ structure)

## Environment variables
- LEGIFRANCE_CLIENT_ID
- LEGIFRANCE_CLIENT_SECRET

## Contributing
See CONTRIBUTING.md
