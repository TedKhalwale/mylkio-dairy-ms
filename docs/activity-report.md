# Activity by person

Built 7 December 2026 (from the section 30 backlog). No database change.

On a farm with a team, the owner wants to see who has been recording, and what. The weekly summary already counted milk, health and breeding records per person for one week.

## What it does

Settings, under the farm report and income statement: **Activity by person** (Farm Pro and Custom, the plans with team logins; owners and managers). Pick this month, last month or the last 7 days. For each person:

- how many records they saved, by kind (milk, health, breeding, deliveries, payments, expenses), and how many of those were later voided;
- "Show records": their records newest first (up to 50, then "and N more"): the date, what it was (for example "Delivered 2 L to Mama Wanjiku"), the day it was saved when that differs, and voided ones struck through.

Records saved before names were kept are listed once, last, as "Not known", so nothing disappears.

## Rules

`lib/activity-report.ts`. A record counts on the day it was **saved** (Africa/Nairobi), because that is when the person did the work. A payment taken at delivery is part of the delivery and is not counted again. Voided records are counted apart: who voided them is not stamped.

The name comes from `recordedBy`, stamped on the person's phone when the record is saved. Milk, health and breeding records already had it; deliveries, payments and expenses get it from this change, so their counts start now. The server keeps `updated_by` and an audit row per change, but the phone's copy of a record does not carry them; a server-side report from the audit log would also show voids and edits, and would need a new database function.

Tests: `tests/activity-report.test.ts`.
