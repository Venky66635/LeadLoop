# LeadLoop field study

**Status** — Software test completed with fictional data. Evidence of interviews, observation, consent, baseline and pilot use is pending. The design is a hypothesis until a gym operator validates it.

## Interview three people who handle trial bookings

Invite a receptionist, trainer who handles enquiries and manager, or three front-desk operators. Ask each for permission to take anonymous notes. Do not collect customer conversations or identifying screenshots.

> I’m testing a way for gyms to track trial requests. Could you walk me through one recent enquiry with identifying details removed? I’d like to understand the process before suggesting changes. May I take anonymous notes? It’s fine to skip any question.

1. Where did the last enquiry come from, and who first noticed it?
2. How did you decide when to respond? What happened during the next shift?
3. How did you know the visitor had agreed to a trial? Where did you check availability?
4. What happened the last time someone did not reply? When did you stop contacting them?
5. Which records can you count reliably? What information should stay out of this tool?

| Anonymous role code | Current workflow | Failure observed | Evidence or uncertainty | Change to test |
|---|---|---|---|---|
| A | Pending | | | |
| B | Pending | | | |
| C | Pending | | | |

Observe a shift with permission. Trace an anonymous request from arrival to first human reply, follow-up, booking and attendance. Record who owns each handoff, the tool used and any unavailable timestamp. Separate direct observation from what people recall. Revise or remove features that do not match the observations.

## Agree on a small test

Obtain an operator’s explicit agreement before using any real records. Document the dates, purpose, staff access, permitted data, retention period, deletion process, right to stop, and whether anonymous findings can be shown to a hiring manager. Keep evidence of permission privately. Consent for a visitor to receive trial emails is separate.

Suggested comparison for discussion with the operator: two equal 14-day intake periods with the same weekdays, channels, coach capacity and opening hours. Allow seven additional days after each window for outcomes. Freeze each result then. Do not move unresolved baseline requests into the pilot count. Use the same deadline definition in both periods. If reminders would violate agreed contact hours, change the prototype and retest first.

### Baseline

Use the current intake process and the **Before** sheet. Record opt-in requests once per active enquiry with an anonymous code. Capture intake, first human reply, final status and number of missed deadlines. If existing logs are incomplete, collect a prospective baseline using the same form fields without exposing the operator to the dashboard reminders. Do not backfill guessed times. Keep only coded measurement records in the tracker.

### Pilot

Use the local pilot and the **Pilot** sheet. Enter the same measures at the agreed cutoff. Record the number of distinct days the operator took action during each intake window in **Comparison**. Capture staffing changes, discounts, closures and any outages separately. The rolling report is useful for daily operations, but the workbook holds the matched, frozen periods. Do not import a demo export into the study. Each worksheet accommodates 150 requests.

| Measure | Definition |
| --- | --- |
| Booking rate | Confirmed trials, attended trials and no-shows divided by all unique opt-in enquiries. Exclude cancellations from the numerator. Show counts alongside the percentage. |
| Median first reply | Median elapsed minutes from intake to first logged human reply among replied requests. Report the unanswered count separately. Record replies promptly to reduce logging error. |
| Missed follow-ups | Count each deadline crossed once, including late replies and still overdue tasks. Proposed deadlines are two hours for a first reply and 24 hours after each contact. |
| Active usage | Distinct local dates with a logged staff action, including a draft save. Form submissions and automatic events do not count. Report the period length. |

## Case study to complete with evidence

- **Observed problem** — What did all three interviews reveal? What did the shift observation confirm or contradict?
- **Intervention** — Which part of LeadLoop did the gym agree to try? What was changed after observation?
- **Comparison** — Enter dates and aggregate results below. Report rate changes in percentage points. Report medians in minutes.
- **Interpretation** — State sample size, missing records, differences in staffing or promotions and time allowed for booking. A simple before-and-after comparison alone cannot establish causality.

| Metric | Baseline | Pilot | Difference |
|---|---|---|---|
| Enquiries | Pending | Pending | — |
| Bookings | Pending | Pending | — |
| Booking rate | Pending | Pending | — |
| Median response and reply count | Pending | Pending | — |
| Missed deadlines | Pending | Pending | — |
| Active days | Pending | Pending | — |

If the evidence is sparse, say “The pilot had too few enquiries to assess a change in booking rate. I can demonstrate the workflow tests and describe what the operator observed.” If no pilot took place, say that directly.

## Reproducible test evidence

Run `node --test test.js`. One fixed scenario begins with consent at 9 am. By 11.05 am there is one missed deadline and no booking. Saving the draft leaves the alert open. Logging a reply at 11.10 am records 130 minutes, keeps one historical miss and removes the overdue alert. At noon the operator confirms a future slot, creating one booking. This is a single simulated workflow test and provides no evidence of a business improvement.
