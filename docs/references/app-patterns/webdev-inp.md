Source: https://web.dev/articles/inp — fetched 2026-10-04

# Interaction to Next Paint (INP)

## Key passages

- "INP is a metric that assesses a page's overall responsiveness to user interactions by observing the latency of all click, tap, and keyboard interactions."
- "The intent of INP is not to measure all the eventual effects of an interaction ... but the time that the next paint is being blocked."
- "An INP below or at 200 milliseconds means a page has good responsiveness."
- "An INP above 500 milliseconds means a page has poor responsiveness."

## Takeaways

- Budget: INP at or under 200 ms; the next paint after a tap must not wait on the network.
- This is why optimistic UI matters: paint first, sync after.
