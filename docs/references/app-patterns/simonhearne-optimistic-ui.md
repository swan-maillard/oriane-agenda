Source: https://simonhearne.com/2021/optimistic-ui-patterns/ — fetched 2026-10-04

# Optimistic UI Patterns for Improved Perceived Performance (Simon Hearne)

## Key passages

- "Speed is in the eye of the beholder, it is a perception of how fast an experience feels."
- "Optimistic UI patterns decouple user feedback from the network."
- "As humans we start to notice delays around 100ms and frustration increases with the delay."
- "Only if the API call fails multiple times is the action 'undone' in the UI - the heart icon simply fades back to the unchecked state."

## Takeaways

- Secondary source (practitioner blog), used for the like-button example only.
- Failure path matters: revert quietly, retry before undoing.
