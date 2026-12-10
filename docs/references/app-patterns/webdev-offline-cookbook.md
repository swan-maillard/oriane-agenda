Source: https://web.dev/articles/offline-cookbook — fetched 2026-10-04

# The Offline Cookbook (stale-while-revalidate, cache then network)

## Key passages

- "The idea is to show the cached data first, then update the page when and if the network data arrives."
- "Don't 'disappear' something the user may be reading or interacting with."
- "Twitter adds the new content above the old content and adjusts the scroll position so the user is uninterrupted."

## Takeaways

- Show cached data first and refresh behind it. Never swap content under the reader; keep scroll position when new items arrive.
