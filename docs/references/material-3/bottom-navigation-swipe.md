Source: https://m2.material.io/components/bottom-navigation ; https://m1.material.io/components/bottom-navigation.html — fetched 2026-10-04

# Bottom navigation: scrolling and transitions between destinations (Material 2 and Material 1)

> Two excerpts on the same behaviour, each under its own source line. The Material 3 rule
> (« Don't swipe between destinations ») is in `navigation-bar.md`, section Behavior.

## Material 2 bottom navigation: transitions between destinations

Source: https://m2.material.io/components/bottom-navigation — fetched 2026-10-04

> Excerpt only: the Scrolling and Transitions sections of the Material 2 page (a script-built app,
> rendered with a headless browser). The rest is omitted.

### Scrolling

Upon scroll, the bottom navigation bar can appear or disappear:

- Scrolling downward hides the bar
- Scrolling upward reveals it

The bottom navigation bar can disappear to allow more space for content.

### Transitions

A fade-through transition pattern is recommended for transitions between bottom navigation destinations. Lateral (side-to-side) transitions may imply a peer relationship between the items that does not exist, or mislead users into thinking they can use gestures to navigate between sections.

**Do**

Transition between active and inactive bottom navigation destinations using a cross-fade animation.

**Don't**

Avoid using lateral motion to transition between views. Lateral motion is reserved for navigating between peers.

## Material 1 bottom navigation: behavior

Source: https://m1.material.io/components/bottom-navigation.html — fetched 2026-10-04

> Excerpt only: the Scrolling and Behavior lines of the archived Material 1 page (no longer
> maintained). Video links removed.

### Scrolling

The bottom navigation bar can appear and disappear dynamically upon scrolling:

* Scrolling downward hides the bottom navigation bar
* Scrolling upward reveals it

The bottom navigation bar can disappear and reappear to allow immersive content views.

The bottom navigation bar remains in view when navigating through the app’s hierarchy.

Using swipe gestures on the content area does not navigate between views.

**Do.**

Transition between active and inactive views using a cross-fade animation.

**Don’t.**

Avoid using lateral motion to transition between views.
