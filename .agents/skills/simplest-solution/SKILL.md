---
name: simplest-solution
description: >-
  Use when designing, planning, or implementing any feature, architecture, or
  fix to ensure the simplest working solution is chosen first and complexity
  is deferred until unavoidable.
---

# Prefer the Simplest Solution Possible

Always choose the simplest working design and implementation. Avoid speculative complexity, premature abstractions, and unnecessary moving parts until real requirements force them.

## Principles

1. **Solve only today's problem**: Do not add roles, settings tables, plugin hooks, multi-provider abstractions, or "for later" extension points unless explicitly requested.
2. **Use what already exists**: Prefer existing helpers, standard library APIs, and platform features over new wrappers, custom frameworks, or extra dependencies.
3. **Flatten the architecture**: Fewer files, fewer layers, fewer tables, and fewer configuration knobs. If a single function, env var, or direct call works, do not introduce a service or indirection layer.
4. **Keep state minimal**: Avoid extra state machines, caches, or sync cursors when a simpler stateless or single-source approach works.
5. **Defer, don't block**: Make sure the simple choice does not paint you into a corner (e.g., keep schemas clean), then stop there.

## Checklist Before Proposing or Writing Code

- Can any table, endpoint, option, or abstraction be removed without breaking the current requirement? If yes, remove it.
- Is there a simpler way to achieve the exact same user-visible behavior with half the code? If yes, use it.
- Never sacrifice correctness, data integrity, or security boundaries in the name of simplicity.
