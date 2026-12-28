---
name: "LeadLoop"
description: "An Apple-inspired workspace for gym enquiries and trial bookings."
colors:
  accent: "#006edb"
  active: "#0064cf"
  hover: "#005fca"
  tint: "#e9f3ff"
  green: "#08743a"
  red: "#c82c29"
  contacted: "#ff245b"
  booked: "#12b85e"
  attended: "#007dff"
  source: "#0a84ff"
  ink: "#1d1d1f"
  muted: "#68686e"
  line: "#e4e4e8"
  wash: "#f5f5f7"
  rail: "#eeeef1"
  paper: "#ffffff"
  button: "#efeff2"
  field: "#f1f1f4"
  track: "#e6e6eb"
  overdue: "#ffebe9"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "clamp(44px, 5.2vw, 84px)"
    fontWeight: 720
    lineHeight: 1.03
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 720
    lineHeight: 1.17
    letterSpacing: "-0.04em"
  metric:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 670
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 660
    lineHeight: 1.17
    letterSpacing: "-0.03em"
  subheading:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 640
    lineHeight: 1.17
    letterSpacing: "-0.018em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "-0.012em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 570
    lineHeight: 1.45
  field:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 420
    lineHeight: 1.45
  action:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 560
    lineHeight: 1.45
rounded:
  corner: "22px"
  button: "100px"
  field: "12px"
  segment: "9px"
  navigation: "11px"
  tag: "20px"
  badge: "99px"
  dialog: "26px"
  dock: "38px"
spacing:
  gap: "20px"
  pad: "25px"
  side: "238px"
  stack: "18px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "0 18px"
  button-primary-hover:
    backgroundColor: "{colors.hover}"
  button-secondary:
    backgroundColor: "{colors.button}"
    textColor: "{colors.active}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "0 18px"
  button-danger:
    backgroundColor: "{colors.button}"
    textColor: "{colors.red}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "0 18px"
  link:
    textColor: "{colors.active}"
  field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.field}"
    padding: "11px 13px"
  navigation-current:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.navigation}"
    padding: "0 12px"
  dock:
    backgroundColor: "#ffffffe6"
    rounded: "{rounded.dock}"
    padding: "5px"
  periods:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.field}"
    padding: "3px"
  period-selected:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.segment}"
    padding: "7px 3px"
  overdue:
    backgroundColor: "{colors.overdue}"
    textColor: "{colors.red}"
    rounded: "{rounded.badge}"
    padding: "0 9px"
  chart:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.corner}"
    padding: "22px 25px"
  metric-strip:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.corner}"
    padding: "22px 0"
  queue-row:
    padding: "14px 25px"
  status-booked:
    backgroundColor: "#e3f9ea"
    textColor: "{colors.green}"
    rounded: "{rounded.tag}"
    padding: "4px 10px"
---

# LeadLoop design system

## Overview

**The reception desk**

A receptionist can start with the day’s work or investigate a number. The first five follow-ups appear in deadline order. Choosing a ring chart, stage or source opens the enquiries behind it. A visitor’s initials, name and status carry through from the list to the detail view.

LeadLoop borrows the grouped menus, large page titles and translucent navigation of Apple apps. The white loop on its blue tile identifies the workspace and the visitor form. On the form, the gym gets half the screen for a photograph and a short invitation. The other half gives the visitor room to choose a time and grant permission for email.

**Key characteristics**

- White groups on soft grey, with fine dividers between related items
- A blue primary action and a raised white selection in each segmented control
- Three concentric rings beside the counts and percentages they represent
- A five-tab dock within reach on smaller screens

## Colors

### Primary

Action blue fills the main button, selected sidebar row and selected calendar day. Use the deeper link blue for text actions and the active dock tab. A pale blue tint marks notices. The brand tile blends sky blue, blue and deep blue beneath a white loop with a cyan crossing.

### Secondary

- **Booking funnel.** Read from the outside in. Pink means Contacted, green means Booked and blue means Attended. Each track uses the corresponding stage colour at 12% opacity.
- **Sources.** Every bar uses the same blue. Order sources by volume and print both the count and share.
- **Status.** New uses blue, Contacted violet, Booked and Attended green, No-show red and Closed grey. The words identify the current state. The rings count milestones across the period.
- **Feedback.** Green text marks successful saves and favourable changes. Red text marks overdue work, adverse changes, errors and destructive actions.

**The shared total rule.** Divide each stage count by all enquiries in the selected period. Keep that total in the centre and pair every colour with its stage name, count and percentage.

### Neutral

Use ink for names, headings and totals. Dates, email addresses and supporting percentages use muted grey. White groups sit on the canvas beside a slightly darker sidebar.

## Typography

Use the Apple system stack with locally bundled Inter and system sans-serif fallbacks. Tabular numerals keep times, counts and percentages aligned as they change.

- **Invitation.** Set the two-line heading in white over the shaded photograph. It scales with the viewport and becomes 38px at 740px and below.
- **Page title and metrics.** Give the page title the strongest weight. Put the change beside each total on a common baseline at desktop width.
- **Section titles and labels.** Use section titles for whole groups, subheadings for tasks inside a group and labels immediately above fields.
- **Reading.** Keep explanatory paragraphs and lists within 72ch at 1.75 line height. Reports align numeric columns to the right.

## Layout

The fixed sidebar sits beside a centred workspace up to 1440px wide with 3.45% horizontal padding. At standard desktop widths the summary shares one row. The booking funnel and sources split the next row in a 1.45 to 1 ratio, with at least 338px for sources. The queue spans the workspace below.

| Viewport width | Change |
| --- | --- |
| 1550px and above | Widen the sidebar to 258px. Use 29px panel padding and 24px gaps. |
| 1250px and below | Narrow the sidebar to 211px. Use 19px padding and 16px gaps. Stack report columns. |
| 1080px and below | Move the sidebar behind the menu. Show a sticky header and floating dock. Arrange preferred times in two columns. |
| 870px and below | Stack the funnel, queue and sources in that order. Move the photograph above the form. |
| 740px and below | Collapse the table to two lines per person. Keep the name, status, time or next step and chevron in view. Wrap the seven calendar days into four columns. |
| 611–740px | Keep period controls alongside the title and limit the ring diagram to 182px. |
| 610px and below | Move periods below the title. Split the summary into two rows of two. Use 14px gutters and gaps, 16px insets and a bottom sheet. Tighten vertical spacing at heights up to 790px. |
| 375px and below | Reduce gutters to 10px and panel insets to 12px. Expand the dock to 97% of the viewport. |

The public form sits in a column up to 440px wide, or 500px when stacked. Use the weights photograph by [Danielle Cerullo on Unsplash](https://unsplash.com/photos/CQfNt66ttZM) from `public/gym.jpg`. Keep the dumbbells in the crop and shade both edges vertically for the gym name and invitation.

## Elevation & Depth

**The solid surface rule.** Keep lists, charts and forms opaque. Use translucency on the sticky header, the dock and the dialog header where content scrolls underneath.

- **White groups** use a low shadow (`0 2px 5px #1a223508, 0 6px 22px #1a223504`). Separate rows with a 1px divider.
- **Active segments** lift slightly above their grey track (`0 0 0 .5px #00000008, 0 1px 4px #0002`).
- **Floating navigation** uses a white inner rim and soft shadow above the safe area. Blur underlying content by 24px with 165% saturation.
- **Dialogs** cast a wider shadow (`0 28px 100px #08091630`) over a dimmed backdrop with 6px blur.

Reduced transparency or increased contrast makes translucent headers and the dock white and removes backdrop filtering. Increased contrast also darkens dividers, muted text, action blue and alert red. Reduced motion disables transitions, scale effects and animation.

## Shapes

Use broad corners on white groups, tightening to 20px on phones. Fields and segmented controls share a radius, with tighter corners on the moving white selection. Use capsules for actions and circular initials for people. Round the ends of the three ring strokes and the 7px source bars.

## Components

- **Navigation.** Group the five daily destinations above the form and case study. Keep help, settings and the account near the bottom. Sidebar rows pair 19px line icons with text and mark the current page with `aria-current`. The dock repeats the five destinations and the overdue count.
- **Actions.** Add enquiry and Log first reply use solid blue. Copy draft and Save draft use pale grey. Use red text for closing or deleting. Buttons are at least 40px tall, rising to 48px on the public form. The primary fill darkens on hover. A press scales it to 96.6% and disabled buttons dim to 58% opacity. Links underline on hover.
- **Segments.** Place 7D, 14D, 30D, 60D and All in one group. Use `aria-pressed` for periods and native radios for preferred times. Raise the selected segment in white and lighten unselected segments on hover.
- **Fields and focus.** Leave 6px below form labels. Use grey fields on white and bordered white fields in the drawer. Focus adds a blue border and pale 2px outline. Buttons and links use a 3px blue outline with a 3px offset. Inset the outline on list rows. Focus the inline alert after a submission error.
- **Charts.** Draw rings from twelve o’clock with radii of 97, 75 and 53 and an 18-unit stroke in a 220-unit square. The diagram opens the full period. Each stage row and source bar opens its own subset. Use an empty message when the period has no enquiries.
- **Queue.** Make each ruled row one button. On hover, tint the row blue and underline Review. Initials measure 38px across on desktop, 35px in compact rows and 42px in the detail view.
- **Enquiry details.** Keep the heading and close control visible above the scrolling form. The right drawer is up to 490px wide. On phones it slides up to 95dvh with 24px top corners. Group source, preference and deadline above the relevant booking or reply controls.
- **Trial request.** Leave email consent unchecked. Present the preferred time as a choice. After submission, show “Request received” and explain when the team will confirm the appointment.

## Do's and Don'ts

### Do

- **Do** keep the queue in deadline order across all periods. The date selector filters the summary and charts.
- **Do** show booking rate changes in percentage points (pp). Give a shorter median reply time a green downward arrow.
- **Do** pair a late deadline with a clock and the word “late”. Keep the deadline visible on narrow screens.

### Don't

- **Don't** replace initials with generated portraits.
- **Don't** count a saved draft as a reply or a preferred time as a confirmed booking.
- **Don't** present fictional demo figures as results from a gym pilot.
