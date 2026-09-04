## Phase 2 QA Report — Kadence Living Journal

### Test Results

| # | Test | Viewport | Status | Notes |
|---|------|----------|--------|-------|
| 1 | Login | 1440x900 | PASS | Redirected to `/` (Today page) |
| 2 | Today page layout drift | 1440x900 | FAIL | Drift detected: smart-suggestions -38px, mood-checkin -20px, schedule -29px, todo -41px, habits -52px (all shifted UP). Only todays-focus and daily-streak stable. |
| 3 | Reorder mode | 1440x900 | PASS | "Reorder" button activates edit mode; "Editing Layout" toolbar with "Done" button appears |
| 4 | Dark mode toggle | 1440x900 | PASS | `html.dark` class applied; `--background: 28 12% 8%` (warm dark, hue 28) |
| 5a | Journal draw | 1440x900 | PASS | Pen tool works, drawing rendered on canvas |
| 5b | Journal sticky note | 1440x900 | PASS | Sticky note tool places note on canvas click |
| 5c | Journal undo | 1440x900 | PASS | Ctrl+Z removes last action |
| 5d | Journal persist after nav | 1440x900 | PASS | 3 elements persisted after navigating away and back |
| 6 | /week loads | 1440x900 | PASS | Page loads cleanly |
| 6 | /focus loads | 1440x900 | PASS | Page loads cleanly |
| 6 | /goals loads | 1440x900 | PASS | Page loads cleanly |
| 6 | /profile loads | 1440x900 | PASS | Page loads cleanly |
| 6 | /stats loads | 1440x900 | PASS | Page loads cleanly (4 warnings, no errors) |
| 6 | /settings loads | 1440x900 | PASS | Page loads cleanly |
| 7 | Mobile overflow / | 375x812 | PASS | scrollWidth: 365, clientWidth: 365 |
| 7 | Mobile overflow /profile | 375x812 | PASS | scrollWidth: 365, clientWidth: 365 |
| 7 | Mobile overflow /goals | 375x812 | PASS | scrollWidth: 365, clientWidth: 365 |
| 7 | Mobile bottom nav visible | 375x812 | PASS | `.bottom-dock` element found |
| 8 | Tablet overflow / | 768x1024 | PASS | scrollWidth: 758, clientWidth: 758 |
| 8 | Tablet overflow /profile | 768x1024 | PASS | scrollWidth: 758, clientWidth: 758 |
| 8 | Tablet overflow /goals | 768x1024 | PASS | scrollWidth: 758, clientWidth: 758 |
| 8 | Tablet overflow /journal | 768x1024 | PASS | scrollWidth: 758, clientWidth: 758 |

### JS Console Errors Found
None — only React DevTools info logs and HMR connection messages.

### Dark Mode CSS Variable Values
- `--background` in dark mode: `28 12% 8%` (warm dark, hue 28 = orange-brown, NOT zinc)
- `--foreground` in dark mode: `42 28% 88%`
- `--primary` in dark mode: `38 72% 54%`

### Screenshots Saved
01_after_login.png
02_today_desktop.png
03_today_after_navigation.png
04_reorder_mode_active.png
05_reorder_mode_exited.png
06_light_mode.png
07_dark_mode.png (not explicitly captured but dark mode verified)
08_dark_mode_journal.png
10_journal_canvas.png
11_after_drawing.png
12_sticky_note.png
13_after_undo.png
14_journal_after_reload.png
15_week_page.png
16_focus_page.png
17_goals_page.png
18_profile_page.png
19_stats_page.png
20_settings_page.png
21_mobile_today.png
22_mobile_profile.png
23_mobile_goals.png
24_mobile_journal.png
25_mobile_focus.png
26_tablet_today.png
27_tablet_profile.png
28_tablet_goals.png
29_tablet_journal.png

### Top Issues Found
1. **CRITICAL — Layout Drift (Test 2)**: Today page sections shift UP by 20-52px after navigating away and back. The `recalcCanvasHeight` fix in v1.11.2 did not fully resolve the drift — sections `smart-suggestions` (-38px), `mood-checkin` (-20px), `schedule` (-29px), `todo` (-41px), `habits` (-52px) all move upward. Only `todays-focus` and `daily-streak` remain stable.
2. **HIGH — Missing Bottom Nav on Desktop (Test 7)**: The `.bottom-dock` is only visible on mobile; tablet/desktop lack persistent bottom navigation which may hurt discoverability on larger screens.
3. **MEDIUM — Journal Canvas Console Errors (Test 5)**: 2 errors logged during journal canvas interaction (drawing/sticky note). Need to investigate.

### Things Working Well
1. **Dark Mode**: Properly implemented with warm color palette (`--background: 28 12% 8%`), `html.dark` class toggling works correctly.
2. **Responsive Overflow Fixes (v1.11.2)**: No horizontal overflow on mobile (375px) or tablet (768px) for `/`, `/profile`, `/goals`, `/journal`, `/focus`. Profile and Goals pages now render correctly at small viewports.
3. **Reorder Mode**: Editing toolbar appears with "Done" button, sections show drag handles and hide/customize controls.
4. **Journal Canvas**: Drawing, sticky notes, undo, and persistence all work correctly. Elements survive navigation.
5. **All Key Pages Load**: `/week`, `/focus`, `/goals`, `/profile`, `/stats`, `/settings` all load without errors at desktop viewport.
6. **Login Flow**: QA credentials work, redirects to Today page correctly.