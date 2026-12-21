# Visual language

Home uses one full-bleed local sky and lake. The moon is decorative. Use cream #fff3de on deep water #041b27, gold #ffda9f for icons and #112933 on the primary cream button. The iOS source of truth is src/ui/one-lake.tsx. Georgia headings sit above system text. Reserve 44 pt minimum touch targets and let large type scroll below fixed controls.

## Supporting screen tokens (verify contrast for final pairings)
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
Home leads with a single cream The Other Side button and a short face-down invitation. Two lighter choices invite noticing or perspective. A returned boat can take priority without hiding the lake. The Shore holds Saved thoughts and the underwater view.
Exercises keep Exit and Help reachable. Rain opens with the turn-over invitation, optional sound, Rain options and a button alternative. Offer a postcard only after clearing. Use still artwork with Reduce Motion. Never require audio, a gesture or a timer to finish.
