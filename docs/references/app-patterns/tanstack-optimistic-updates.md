Source: https://tanstack.com/query/latest/docs/framework/vue/guides/optimistic-updates — fetched 2026-10-04

# Optimistic Updates (TanStack Query, Vue)

## Key passages

- Via UI: "This is the simpler variant, as it doesn't interact with the cache directly."
- "Cancel any outgoing refetches (so they don't overwrite our optimistic update)"
- "In most cases, it is most useful to pass a rollback function" returned from onMutate.
- "Always refetch after error or success" via invalidateQueries in onSettled.
- "If you only have one place where the optimistic result should be shown, using variables works best. However, if you have multiple places requiring updates, manipulating the cache automatically handles this."

## Takeaways

- Pattern for answers, favourites, flashcard grades: cancelQueries, snapshot, setQueryData, rollback on error, invalidate on settled.
