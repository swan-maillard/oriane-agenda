Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color — fetched 2026-10-04

# `<meta name="theme-color">`

> Page text kept from the introduction onward; MDN chrome and compatibility table trimmed.

The **`theme-color`** value for the [`name`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name) attribute of the [`<meta>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta) element indicates a suggested color that user agents should use to customize the display of the page or of the surrounding user interface.
If specified, you define a theme color using a [`content`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#content) attribute in the `<meta>` element as a CSS [`<color>`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value) value.

For example, to indicate that a document should use `cornflowerblue` as a theme color, set the `<meta>` as:

```html
<meta name="theme-color" content="cornflowerblue" />
```

To set the media to which the theme color metadata applies, include the [`media`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#media) attribute with a valid media query list (see the `theme-color` media query example).

## Usage notes

A `<meta name="theme-color">` element has the following additional attributes:

[`content`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#content)
:   A `<meta>` element with `name=theme-color` must have a `content` attribute that defines the theme color.
    The value of `content` attribute is as follows:

    [`<color>`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value) value
    :   A valid color value, such as hexadecimal, RGB, named color, etc.

`media` Optional
:   Any valid media type or query.
    If provided, the options for the document's theme color defined in the `content` attribute are suggested to the browser when the media query matches.

## Examples

### Setting a color value

Consider the following code that uses `<meta>` to set a theme color:

```html
<meta name="theme-color" content="#4285f4" />
```

The following image shows the effect of this setting in Chrome on an Android mobile device:

*Image: Image showing the effect of using theme-color*

*Image credit: from [Icons & Browser Colors](https://web.dev/articles/icons-and-browser-colors "External link (opens in new tab)"), created and shared by Google and used according to terms described in the [Creative Commons 4.0 Attribution License](https://creativecommons.org/licenses/by/4.0/ "External link (opens in new tab)").*

### Using a media query with `theme-color`

You can provide a media type or query inside the [`media`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#media) attribute.
The `theme-color` will then only be set if the media condition is true.
For example:

```html
<meta
  name="theme-color"
  content="cornflowerblue"
  media="(prefers-color-scheme: light)" />
<meta
  name="theme-color"
  content="dimgray"
  media="(prefers-color-scheme: dark)" />
```

## Specifications

| Specification |
| --- |
| [HTML # meta-theme-color](https://html.spec.whatwg.org/multipage/semantics.html#meta-theme-color) |

## See also

* `<meta>` `name` attribute [`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme) value
* [`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme) CSS property
* [`prefers-color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme) media query
