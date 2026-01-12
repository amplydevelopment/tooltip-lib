# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## 0.0.1 (2026-01-12)

### Features

- **Initial Release** - Attribute-based tooltip library for Webflow

#### Attributes

- `amply-tooltip` - Marker attribute
- `amply-tooltip-text` / `amply-tooltip-html` - Content
- `amply-tooltip-placement` - Position (top, bottom, left, right, etc.)
- `amply-tooltip-theme` - Theme (dark, light)
- `amply-tooltip-animation` - Animation (fade, scale, shift-away, shift-toward)
- `amply-tooltip-duration` / `amply-tooltip-delay` - Timing
- `amply-tooltip-trigger` - Trigger (hover, click, focus, manual)
- `amply-tooltip-interactive` - Allow hovering over tooltip
- `amply-tooltip-arrow` - Show/hide arrow
- `amply-tooltip-offset` - Distance from element
- `amply-tooltip-max-width` - Max tooltip width

#### Technical

- Zero-config auto-initialization
- TypeScript support with full type exports
- Zod validation for all options
- HTML entity decoding for safe attribute values
- ESM build with minified version
