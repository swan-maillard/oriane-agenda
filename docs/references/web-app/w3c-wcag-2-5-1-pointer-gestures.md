Source: https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html — fetched 2026-10-04

# Understanding SC 2.5.1 Pointer Gestures (Level A)

> Excerpt only: the criterion, the intent and the path-based versus dragging distinction. Examples and techniques sections are omitted.

## In Brief

Goal
:   Let users operate touchscreens with one finger and reduced gestures.

What to do
:   Provide single-point operation for all functions.

Why it's important
:   Not everyone can perform complex and multi-touch gestures.

## Success Criterion (SC)

All [functionality] that uses multipoint or path-based gestures for operation can be operated with a [single pointer] without a path-based gesture, unless a multipoint or path-based gesture is [essential].

Note

This requirement applies to web content that interprets pointer actions (i.e., this does not apply to actions that are required to operate the user agent or assistive technology).

## Intent

The intent of this success criterion is to ensure that content can be controlled with a range of pointing devices, abilities, and assistive technologies. Some people cannot perform gestures in a precise manner, or they may use a specialized or adapted input device such as a head pointer, eye-gaze system, or speech-controlled mouse emulator. Some pointing methods lack the capability or accuracy to perform multipoint or path-based gestures.

A **path-based gesture** involves an interaction where the movement of the pointer along a specific path matters. Examples of a **path-based gesture** include swiping/"flicking" (which is only recognized when the user moves in a mostly straight line from the start-point to the end-point), having to move a pointer strictly along a specific path, and other gestures which trace a prescribed path such as drawing a specific shape. Such paths may be drawn with a finger or stylus on a touchscreen, graphics tablet, or trackpad, or with a mouse, joystick, or similar pointer device.

For many gestures, the exact start- and end-points themselves are not relevant – what matters is that the overall gesture (mostly) follows a particular path.
For instance, if a page implemented a horizontal "flick" gesture to move to the previous or next page, the exact point where the user starts the "flick" or ends it is irrelevant, as long as the "flick" gesture is horizontal, is of sufficient length, and is performed above a specific speed.

Examples of **multipoint** gestures include a two-finger pinch/spread zoom, a split tap where one finger rests on the screen and a second finger taps, or a two- or three-finger tap or swipe. Users may find it difficult or impossible to accomplish these if they type and point with a single finger or stick.

Authors must ensure that their content can be operated without multipoint or path-based gestures. Multipoint or path-based gestures can be used so long as the functionality can also be operated by another method, such as a tap, click, double tap, double click, long press, or click & hold.

New in WCAG 2.2: Note that the [single pointer] non-path-based alternative can't exclusively rely on a [dragging movement], as this would fail the requirements of [2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements).

An exception is made for functionality that is inherently and necessarily based on complex paths or multipoint gestures. For example, entering your signature may be inherently path-based (although acknowledging something or confirming your identity need not be).

This success criterion applies to gestures in the author-provided content, *not* gestures defined by the operating system, user agent, or assistive technology. Examples of operating system gestures on touchscreen devices would be swiping down from the top of the screen to see system notifications, and gestures to operate built-in assistive technologies. Examples of user agent-implemented gestures on touchscreen devices would be horizontal flicking motions implemented by browsers for navigating back or forward within the page history, or vertical flicking gestures to "fling" page content (or content inside natively scrollable containers) to scroll it. For assistive technology, examples include gestures used to operate a screen reader on a touchscreen device, such as swiping left or right to move the screen reader's cursor to the previous or next element.

This success criterion *does not apply* to gestures that involve dragging in any direction, not restricted or limited to a specific path. However, such gestures do require fine motor control. Authors are encouraged to provide non-dragging methods – for instance, a drag and drop operation could also be achieved by selecting an item (with a click/tap and keyboard interaction) and then selecting its destination as a second step. New in WCAG 2.2: These cases are covered in [Success Criterion 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements).

### The difference between path-based Pointer Gestures and Dragging

In a path-based gesture, what matters is how the pointer moves: its path or direction (and sometimes its speed). For some gestures, even the exact start- and end-points may not matter.

*Image: Illustration of a stylized finger on a hand touching an initial point 1, then moving in a straight horizontal line to a second point 2.*

Figure 1. A **path-based gesture** where pointer movement is only recognized when it occurs in a straight line from the start-point to the end-point. If the user strays from the straight directional path, the gesture is not recognized, has no effect, or is cancelled.

Dragging movements, on the other hand, generally involve "picking up" or "grabbing" an object with a pointer (such as mouse cursor or a finger) and moving it to some other position.

*Image: Illustration of a stylized finger on a hand touching an initial point 1, then moving in a variable and random path, until finally reaching a second point 2.*

Figure 2. With a **dragging gesture** only the start- and end-point matter.

This type of movement from the start-point (where the object is first picked/grabbed) to the end-point (where it is dropped/released) that does not require the user to follow any particular path, direction, or speed, is therefore not a path-based gesture.

*Image: A range input slider with a hand-shaped mouse pointer on the slider thumb*
