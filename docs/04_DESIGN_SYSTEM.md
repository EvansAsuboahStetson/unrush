# Visual language

Design principle: warm, quiet, premium editorial rather than clinical dashboard. Large whitespace, one main action per screen, small number of secondary actions, no decorative badges. Working wordmark `unrush.` in lowercase. Original browser reference demonstrates direction, not required pixel match.

## Tokens (proposed, verify contrast for final pairings)
| Token | Light | Dark |
|---|---|---|
| background | #F6F5EF | #14241F |
| surface | #FFFFFF | #20332B |
| muted surface | #E8EBE1 | #294138 |
| text | #253A30 | #EEF1E8 |
| secondary text | #526459 | #C0CFC4 |
| primary button | #365642 | #C3D8B7 |
| on primary | #FFFFFF | #20332B |
| border | #CBD4C8 | #536A5D |
| error text | #922F2F | #FFB4A9 |
| focus | #365642 | #D3E6C8 |

Use system fonts (iOS SF Pro, web system stack); no remote font. Headline 32/40, section 24/32, body 17/25, caption 14/20 at base size. Scale with system, avoid fixed-height text. Spacing 4, 8, 12, 16, 24, 32, 48; page padding 24 (16 on narrow view); radius 12 cards, 16 buttons; min touch target 44x44pt (web use 44 CSS px). Light/dark follow OS; reduce-motion override combines with system setting. Focus visibly outlined with at least 2px. Do not rely on pale accent color for body text. Contrast WCAG AA: 4.5:1 standard text, 3:1 large text and meaningful non-text components. Validate all real states.

## Components
`Screen`, `TopBar`, `PrimaryButton`, `QuietButton`, `ChoiceCard`, `RatingControl`, `TextField`, `DateChoice`, `ThoughtRow`, `TimerDisplay`, `EmptyState`, `InlineError`, `ConfirmDialog`, `PrivacyNotice`, `HelpLink`. States: default, pressed, focus, disabled, loading, error. Disabled controls explain why where needed. Spinner only for actual I/O; do not simulate delay. Screen width max 560 on web, desktop centered; waiting list may use 720. On iOS safe-area and keyboard avoidance, scroll content but no infinite list. Support 320 CSS px wide and 200% web zoom without horizontal scroll.

## Wireframes (text)
Home: [unrush.] [Help / Settings] / heading / [I need a moment] / 2x2 choices on wide screens, one column at large type / [My waiting room].
Exercise: [Back] [Help] / headline / short prompt / user action / primary / quiet skip. Finish: whitespace, simple circle mark, optional rating, return home. No stock photography required. Use original vector abstract leaf/circle only if it adds no distraction. App icon: simple concentric organic rings in warm sage, no text, verify Apple's current icon requirements.
