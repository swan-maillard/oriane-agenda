Source: https://web.dev/articles/rail — fetched 2026-10-04

# Measure Performance with the RAIL Model

## Key passages

- "Complete a transition initiated by user input within 100 ms, so users feel like the interactions are instantaneous."
- "Produce each frame in an animation in 10 ms or less. Technically, the maximum budget for each frame is 16 ms."
- "Perform work during idle time in 50 ms or less. Any longer, and you risk interfering with the app's ability to respond."
- "Beyond 1000 milliseconds (1 second), users lose focus on the task they are performing."

## Takeaways

- 100 ms response, 16 ms frames (animate transform and opacity only), 50 ms idle chunks.
- The article gives no 200-300 ms transition duration; any such figure is a design choice, not sourced here.
