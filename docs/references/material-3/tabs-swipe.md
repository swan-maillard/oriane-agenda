Source: https://m3.material.io/components/tabs/guidelines ; https://m2.material.io/components/tabs — fetched 2026-10-04

# Tabs: moving between tabs by swiping (Material 3 and Material 2)

> Two excerpts on the same behaviour, each under its own source line. Both pages are script-built
> and were rendered with a headless browser; the rest of each page is omitted.

## Material 3 tabs: behavior

Source: https://m3.material.io/components/tabs/guidelines — fetched 2026-10-04

> Excerpt only: the Behavior section (fixed tabs, swipe within the content area).

### States

By default, tabs inherit enabled states with one active state.The inactive and active states of a tab can inherit a hover, focus, and pressed states.

Active, hover, focused, and pressed states

### Fixed tabs

Fixed tabs display all tabs in a set simultaneously. They are best for switching between related content quickly, such as between transportation methods in a map. To navigate between fixed tabs, tap an individual tab, or swipe left or right in the content area.

Fixed tabs allow users to see all possible kinds of content available

### Tap a tab

Navigate to a tab by tapping on it.

Tapping on a tab directly

### Swipe within the content area

To navigate between tabs, users can swipe left or right within the content area.

Users can swipe between fixed tabs to see related content quickly

Use caution when placing other swipeable content (such as interactive maps or list items) in the content area.

**Do**

Use different gesture directions when using tabs

**Don’t**

Avoid placing swipeable items in the content area of a UI that has tabs, as the user may mistakenly swipe the wrong component

### Scrollable tabs

When a set of tabs cannot fit on screen, use scrollable tabs. Scrollable tabs can use longer text labels and a larger number of tabs. They are best used for browsing on touch interfaces.

## Material 2 tabs: moving between tabs

Source: https://m2.material.io/components/tabs — fetched 2026-10-04

> Excerpt only: the sections on moving between tabs, fixed tabs and scrollable tabs behavior.

An underline and color change differentiate an active tab from the inactive ones.

### Behavior: moving between tabs

Users can navigate between tabs by tapping a tab, or by performing a swipe gesture over content.

**Tap a tab**

Navigate to a tab by tapping on it.

**Swipe within the content area**

To navigate between tabs, users can swipe left or right within the content area.

Use caution when placing other swipeable content (such as interactive maps or list items) in the content area.

**Caution**

Use caution when placing swipeable content in UIs that have tabs, as users could easily swipe the wrong component.

**Don't**

Avoid placing swipeable items in the content area of a UI that has tabs, as the user may mistakenly swipe the wrong component.

[...]

### Fixed tabs: usage

Fixed tabs display all tabs in a set simultaneously. They are best for switching between related content quickly, such as between transportation methods in a map. To navigate between fixed tabs, tap an individual tab, or swipe left or right in the content area.

Use fixed tabs when displaying a limited number of categories.

[...]

Avoid using inconsistent padding on each tab.
On desktop, provide a visual indicator that more tabs are available off screen.

### Scrollable tabs: behavior

To navigate between a set of scrollable tabs, users swipe the set left or right. A tab set can be looped so when a user reaches the last tab in a set, the first tab is shown again.

To select an individual tab, tap it.
