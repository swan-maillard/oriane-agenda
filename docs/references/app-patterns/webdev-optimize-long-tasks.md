Source: https://web.dev/articles/optimize-long-tasks — fetched 2026-10-04

# Optimize Long Tasks

## Key passages

- "Any task that takes longer than 50 milliseconds is a long task."
- "The browser blocks interactions from occurring while a task of any length is running."
- "Yield to the main thread whenever you have user-facing work that should execute sooner."
- "scheduler.yield() is an API specifically designed for yielding to the main thread."

## Takeaways

- Keep tap handlers light; defer heavy work (parsing, large list renders) and yield.
