# AKU Programme Review System: Technical Reference

Generated 7 December 2026 from the latest source code (local working copy, last changed 23 August 2026) and a live PostgreSQL database built from it.

## 1. Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.3 (App Router) with React 19.2, written in TypeScript 5; styling with Tailwind CSS 4 |
| Backend | Next.js Server Actions and Route Handlers running on Node.js (same codebase as the frontend) |
| Database | PostgreSQL (hosted on Neon in production), accessed through Drizzle ORM 0.45 with the postgres.js driver; schema managed with drizzle-kit |
| Authentication | NextAuth (Auth.js) v5, email + password credentials, bcryptjs password hashing, JWT sessions, forced password change on first login, forgot-password email reset |
| Email | Resend API, with templates stored in the database and every send logged in email_events |
| File storage | Uploaded documents stored base64-encoded in the artifacts table (10 MB limit per file) |
| Data import | SheetJS (xlsx) to read the QAI Master Dataset Excel file during seeding |
| Scheduled jobs | tsx scripts: scripts/process-reminders.ts and scripts/process-scheduled-emails.ts |
| Hosting (planned) | Render web service + Neon database |

## 2. Source code layout

| Folder | Contents |
|---|---|
| app/ | Pages: login, dashboard, programmes list, programme workspace (programs/[id]), milestones, admin/users; API routes for auth and document download |
| components/ | UI components, including the workflow timeline (compose/edit/send email, uploads, stage actions) |
| lib/actions/ | Server Actions: workflow transitions, users, milestones |
| lib/db/ | schema.ts (database schema), queries.ts, seed-data.ts (workflow step templates, email templates, director directory) |
| lib/email/ | Email sending through Resend |
| lib/auth/ | NextAuth configuration and role helpers |
| scripts/ | seed.ts, seed-master-dataset.ts, reminder and scheduled-email processors |
| data/ | QAI_Master_Dataset.xlsx (source of real programme data) |

To run locally: `npm install`, create `.env` with DATABASE_URL, AUTH_SECRET, RESEND_API_KEY and EMAIL_FROM (see .env.example), then `npx drizzle-kit push`, `npx tsx scripts/seed.ts`, `npm run dev`.

## 3. Database overview

27 tables, 16 enum types, 35 foreign keys. All primary keys are UUIDs. Every review record hangs off programs → review_cycles, which keeps programme data isolated.

Main relationships:

```
programs 1──* review_cycles 1──* workflow_stages
                    │                 ├──* artifacts
                    │                 ├──* stage_notes
                    │                 └──* email_events
                    ├──* cycle_role_assignments *──1 users
                    ├──* reviewer_nominations
                    ├──* improvement_plan_entries
                    └──* scheduled_emails
email_templates 1──* email_events
qarc_members 1──* qarc_meeting_attendance / qarc_report_reviews
milestones 1──* milestone_subtasks, milestone_feedback
```

| Table | Rows in export | Purpose |
|---|---|---|
| users | 8 | Staff accounts, login credentials (bcrypt hash), persistent role and region. |
| password_reset_tokens | 0 | One-time tokens for the forgot-password email reset flow. |
| programs | 50 | Academic programmes (50 real programmes from the QAI Master Dataset). |
| review_cycles | 56 | One Policy 030 review cycle per programme per cycle number; tracks status and current stage. |
| workflow_stages | 1256 | The ordered workflow steps of each review cycle (21 steps for Cycle 1, 26 for Cycle 2+). |
| cycle_role_assignments | 95 | Who holds which role (director, QAA, reviewer, etc.) within a specific review cycle. |
| reviewer_nominations | 0 | External/internal reviewer nominations with affiliation and expertise. |
| stage_notes | 26 | Free-text notes attached to a workflow stage. |
| improvement_plan_entries | 0 | Improvement plan actions arising from a review. |
| artifacts | 40 | Versioned documents attached to a cycle/stage (SAR, memos, reports). File bytes stored base64 in the row. |
| email_templates | 13 | The 13 official email templates (MEMO, T0, T1, T10, T2, T3, T4, T5, T6, T7, T8, T9, T_VP_NOMINATION) with subject/body patterns, sender/recipient/CC roles and required attachments. |
| email_events | 0 | Log of every email composed/sent, with recipients, CC, send status and failure reason. |
| scheduled_emails | 0 | Emails queued for later sending, with timezone (PK/EA/UK). |
| reminder_rules | 54 | Deadline reminder rules per workflow step. |
| reminder_log | 0 | Record of reminders already sent (prevents duplicates). |
| notifications | 0 | In-app notifications for users. |
| qarc_members | 36 | QARC committee roster (36 members). |
| qarc_meetings | 0 | QARC meetings created in the app. |
| qarc_meeting_agenda_items | 0 | Agenda items (programme reviews) per QARC meeting. |
| qarc_meeting_attendance | 324 | Historical QARC attendance records (324). |
| qarc_meetings_reference | 20 | Reference list of historical QARC meetings. |
| qarc_report_reviews | 115 | Log of which QARC members reviewed which reports. |
| qarc_annual_reports | 9 | References to QARC annual reports. |
| milestones | 0 | Internal coordinator milestones. |
| milestone_subtasks | 0 | Subtasks under a milestone (drives progress bars). |
| milestone_feedback | 0 | Feedback thread on milestones. |
| audit_logs | 0 | Audit trail: actor, action, entity, timestamp, metadata. |

## 4. Tables and columns

PK = primary key, FK = foreign key (with delete rule).

### Users and access

#### users

Staff accounts, login credentials (bcrypt hash), persistent role and region.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| name | text | no |  |  |
| email | text | no |  |  |
| password_hash | text | no |  |  |
| persistent_role | persistent_role | no |  |  |
| region | region | yes |  |  |
| active | boolean | no | true |  |
| must_change_password | boolean | no | true |  |
| created_at | timestamp without time zone | no | now() |  |

Unique: UNIQUE (email)

#### password_reset_tokens

One-time tokens for the forgot-password email reset flow.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| user_id | uuid | no |  | FK → users.id (cascade) |
| token | text | no |  |  |
| expires_at | timestamp without time zone | no |  |  |
| used | boolean | no | false |  |
| created_at | timestamp without time zone | no | now() |  |

Unique: UNIQUE (token)

### Programmes and review workflow

#### programs

Academic programmes (50 real programmes from the QAI Master Dataset).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| name | text | no |  |  |
| entity_name | text | no |  |  |
| entity_short_code | text | yes |  |  |
| level | text | yes |  |  |
| year_of_commencement | integer | yes |  |  |
| region | region | no |  |  |
| discipline_grouping_id | uuid | yes |  |  |
| review_mode | review_mode | no | 'single'::review_mode |  |
| created_at | timestamp without time zone | no | now() |  |

#### review_cycles

One Policy 030 review cycle per programme per cycle number; tracks status and current stage.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| program_id | uuid | no |  | FK → programs.id (cascade) |
| cycle_number | integer | no | 1 |  |
| start_date | timestamp without time zone | yes |  |  |
| sar_due_date | timestamp without time zone | yes |  |  |
| target_completion_date | timestamp without time zone | yes |  |  |
| scheduled_review_year | integer | yes |  |  |
| scheduled_review_type | text | yes |  |  |
| status | cycle_status | no | 'active'::cycle_status |  |
| current_stage_sequence | integer | no | 1 |  |
| created_at | timestamp without time zone | no | now() |  |

#### workflow_stages

The ordered workflow steps of each review cycle (21 steps for Cycle 1, 26 for Cycle 2+).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| sequence_number | integer | no |  |  |
| stage_code | text | no |  |  |
| title | text | no |  |  |
| owner_role | cycle_role | yes |  |  |
| status | stage_status | no | 'pending'::stage_status |  |
| due_at | timestamp without time zone | yes |  |  |
| started_at | timestamp without time zone | yes |  |  |
| completed_at | timestamp without time zone | yes |  |  |
| overdue_dismissed_at | timestamp without time zone | yes |  |  |

#### cycle_role_assignments

Who holds which role (director, QAA, reviewer, etc.) within a specific review cycle.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| role | cycle_role | no |  |  |
| user_id | uuid | yes |  | FK → users.id (no action) |
| external_name | text | yes |  |  |
| external_email | text | yes |  |  |
| sa_member_type | sa_member_type | yes |  |  |
| reviewer_affiliation | reviewer_affiliation | yes |  |  |
| reviewer_expertise | reviewer_expertise | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

#### reviewer_nominations

External/internal reviewer nominations with affiliation and expertise.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| nominee_name | text | no |  |  |
| designation | text | yes |  |  |
| contact_email | text | yes |  |  |
| cv_attached | boolean | no | false |  |
| nomination_reason | text | yes |  |  |
| conflict_of_interest_notes | text | yes |  |  |
| status | text | no | 'proposed'::text |  |
| created_at | timestamp without time zone | no | now() |  |

#### stage_notes

Free-text notes attached to a workflow stage.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| workflow_stage_id | uuid | no |  | FK → workflow_stages.id (cascade) |
| author_user_id | uuid | no |  | FK → users.id (no action) |
| content | text | no |  |  |
| created_at | timestamp without time zone | no | now() |  |
| updated_at | timestamp without time zone | yes |  |  |

#### improvement_plan_entries

Improvement plan actions arising from a review.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| sequence_number | integer | no |  |  |
| good_practice_or_recommendation | text | yes |  |  |
| intended_outcomes | text | yes |  |  |
| weakness_area_cell | integer | yes |  |  |
| action_smart | text | yes |  |  |
| target_date | timestamp without time zone | yes |  |  |
| action_by_role | text | yes |  |  |
| reported_to_role | text | yes |  |  |
| evaluation_evidence | text | yes |  |  |
| submitted_at | timestamp without time zone | yes |  |  |
| presented_to_qarc_at | timestamp without time zone | yes |  |  |

### Documents

#### artifacts

Versioned documents attached to a cycle/stage (SAR, memos, reports). File bytes stored base64 in the row.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| workflow_stage_id | uuid | yes |  | FK → workflow_stages.id (no action) |
| artifact_type | artifact_type | no |  |  |
| version | integer | no | 1 |  |
| file_url | text | yes |  |  |
| file_name | text | yes |  |  |
| file_mime_type | text | yes |  |  |
| file_size_bytes | integer | yes |  |  |
| file_content_base64 | text | yes |  |  |
| status | artifact_status | no | 'draft'::artifact_status |  |
| submitted_by_user_id | uuid | yes |  | FK → users.id (no action) |
| submitted_at | timestamp without time zone | yes |  |  |
| notes | text | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

### Email and reminders

#### email_templates

The 13 official email templates (MEMO, T0, T1, T10, T2, T3, T4, T5, T6, T7, T8, T9, T_VP_NOMINATION) with subject/body patterns, sender/recipient/CC roles and required attachments.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| template_code | text | no |  |  |
| name | text | no |  |  |
| trigger_stage_code | text | yes |  |  |
| subject_pattern | text | no |  |  |
| body_pattern | text | no |  |  |
| sender_role | text | yes |  |  |
| recipient_role | text | yes |  |  |
| cc_roles | jsonb | yes | '[]'::jsonb |  |
| required_attachments | jsonb | yes | '[]'::jsonb |  |
| active | boolean | no | true |  |
| updated_at | timestamp without time zone | no | now() |  |

Unique: UNIQUE (template_code)

#### email_events

Log of every email composed/sent, with recipients, CC, send status and failure reason.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | yes |  | FK → review_cycles.id (cascade) |
| template_id | uuid | yes |  | FK → email_templates.id (no action) |
| triggered_by_stage_id | uuid | yes |  | FK → workflow_stages.id (no action) |
| triggered_by_user_id | uuid | yes |  | FK → users.id (no action) |
| recipients | jsonb | no |  |  |
| cc | jsonb | yes | '[]'::jsonb |  |
| subject | text | no |  |  |
| body | text | no |  |  |
| send_status | email_send_status | no | 'pending'::email_send_status |  |
| failure_reason | text | yes |  |  |
| sent_at | timestamp without time zone | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

#### scheduled_emails

Emails queued for later sending, with timezone (PK/EA/UK).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | no |  | FK → review_cycles.id (cascade) |
| workflow_stage_id | uuid | yes |  | FK → workflow_stages.id (no action) |
| template_id | uuid | yes |  | FK → email_templates.id (no action) |
| subject | text | no |  |  |
| body | text | no |  |  |
| recipient_to | jsonb | no |  |  |
| recipient_cc | jsonb | yes | '[]'::jsonb |  |
| attachment_artifact_ids | jsonb | yes | '[]'::jsonb |  |
| scheduled_for_utc | timestamp without time zone | no |  |  |
| sender_timezone | timezone_choice | no |  |  |
| recipient_timezone | timezone_choice | yes |  |  |
| status | scheduled_email_status | no | 'pending'::scheduled_email_status |  |
| created_by_user_id | uuid | yes |  | FK → users.id (no action) |
| created_at | timestamp without time zone | no | now() |  |
| sent_at | timestamp without time zone | yes |  |  |
| failure_reason | text | yes |  |  |

#### reminder_rules

Deadline reminder rules per workflow step.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| stage_code | text | no |  |  |
| timing | reminder_rule_timing | no |  |  |
| offset_days | integer | no | 0 |  |
| template_code | text | no |  |  |
| label | text | no |  |  |
| active | boolean | no | true |  |
| source_note | text | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

#### reminder_log

Record of reminders already sent (prevents duplicates).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| workflow_stage_id | uuid | no |  | FK → workflow_stages.id (cascade) |
| reminder_rule_id | uuid | yes |  | FK → reminder_rules.id (no action) |
| scheduled_for | timestamp without time zone | no |  |  |
| sent_at | timestamp without time zone | yes |  |  |
| recipient_email | text | yes |  |  |
| status | email_send_status | no | 'pending'::email_send_status |  |
| failure_reason | text | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

#### notifications

In-app notifications for users.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| user_id | uuid | no |  | FK → users.id (cascade) |
| title | text | no |  |  |
| body | text | no |  |  |
| program_id | uuid | yes |  | FK → programs.id (set null) |
| is_read | boolean | no | false |  |
| created_at | timestamp without time zone | no | now() |  |

### QARC committee

#### qarc_members

QARC committee roster (36 members).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| name | text | no |  |  |
| entity | text | yes |  |  |
| join_date | timestamp without time zone | yes |  |  |
| retirement_date | timestamp without time zone | yes |  |  |
| appointment_letter_url | text | yes |  |  |
| status | text | yes |  |  |

#### qarc_meetings

QARC meetings created in the app.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| meeting_date | timestamp without time zone | no |  |  |
| timezone_note | text | yes |  |  |
| zoom_link | text | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |

#### qarc_meeting_agenda_items

Agenda items (programme reviews) per QARC meeting.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| qarc_meeting_id | uuid | no |  | FK → qarc_meetings.id (cascade) |
| item_number | integer | no |  |  |
| title | text | no |  |  |
| review_cycle_id | uuid | yes |  | FK → review_cycles.id (no action) |
| attachment_artifact_id | uuid | yes |  | FK → artifacts.id (no action) |

#### qarc_meeting_attendance

Historical QARC attendance records (324).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| qarc_member_id | uuid | no |  | FK → qarc_members.id (cascade) |
| meeting_label | text | no |  |  |
| meeting_date | timestamp without time zone | yes |  |  |
| present | boolean | yes |  |  |

#### qarc_meetings_reference

Reference list of historical QARC meetings.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| meeting_label | text | no |  |  |
| meeting_date | timestamp without time zone | yes |  |  |
| agenda | text | yes |  |  |
| minutes_url | text | yes |  |  |
| action_items | text | yes |  |  |

#### qarc_report_reviews

Log of which QARC members reviewed which reports.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| member_name | text | no |  |  |
| report_type | text | yes |  |  |
| entity | text | yes |  |  |
| program | text | yes |  |  |
| review_month | timestamp without time zone | yes |  |  |
| comments | text | yes |  |  |

#### qarc_annual_reports

References to QARC annual reports.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| year | integer | no |  |  |
| report_url | text | yes |  |  |

### Coordinator milestones

#### milestones

Internal coordinator milestones.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| title | text | no |  |  |
| description | text | yes |  |  |
| owner_user_id | uuid | no |  | FK → users.id (cascade) |
| program_id | uuid | yes |  | FK → programs.id (set null) |
| deadline | timestamp without time zone | yes |  |  |
| status | milestone_status | no | 'not_started'::milestone_status |  |
| notes | text | yes |  |  |
| created_at | timestamp without time zone | no | now() |  |
| updated_at | timestamp without time zone | no | now() |  |
| completed_at | timestamp without time zone | yes |  |  |

#### milestone_subtasks

Subtasks under a milestone (drives progress bars).

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| milestone_id | uuid | no |  | FK → milestones.id (cascade) |
| title | text | no |  |  |
| deadline | timestamp without time zone | yes |  |  |
| completed | boolean | no | false |  |
| created_at | timestamp without time zone | no | now() |  |
| completed_at | timestamp without time zone | yes |  |  |

#### milestone_feedback

Feedback thread on milestones.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| milestone_id | uuid | no |  | FK → milestones.id (cascade) |
| author_user_id | uuid | no |  | FK → users.id (no action) |
| content | text | no |  |  |
| created_at | timestamp without time zone | no | now() |  |

### Audit

#### audit_logs

Audit trail: actor, action, entity, timestamp, metadata.

| Column | Type | Null | Default | Key |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |
| review_cycle_id | uuid | yes |  | FK → review_cycles.id (set null) |
| actor_user_id | uuid | yes |  | FK → users.id (no action) |
| action | text | no |  |  |
| entity_type | text | yes |  |  |
| entity_id | uuid | yes |  |  |
| metadata | jsonb | yes |  |  |
| timestamp | timestamp without time zone | no | now() |  |

## 5. Enum types

| Enum | Allowed values |
|---|---|
| artifact_status | draft, submitted, under_review, returned, accepted |
| artifact_type | SAR, PAR, IMPROVEMENT_PLAN_ENTRY, DEAN_RESPONSE, QARC_COMMENTARY, NOMINATION_GRID, SITE_VISIT_ITINERARY, QARC_MEETING_MINUTES, QARC_MEETING_AGENDA, MEMO, OTHER |
| cycle_role | DEAN_OR_ENTITY_HEAD, PROGRAMME_DIRECTOR, SAR_CHAIR, SA_GROUP_MEMBER, QARC_MEMBER, EXTERNAL_REVIEWER, REVIEW_TEAM_CHAIR, QAI_TEAM, PROVOST |
| cycle_status | active, completed, overdue |
| email_send_status | sent, failed, pending |
| milestone_status | not_started, in_progress, completed |
| persistent_role | ADMIN, PROVOST, VP_QTL, ASSOC_VP_QTL, QARC_CHAIR, QAI_NET_DIRECTOR, QAA_REGIONAL, QARC_MEMBER, ENTITY_USER |
| region | PK, EA, UK |
| reminder_rule_timing | before, on, after |
| review_mode | single, cluster |
| reviewer_affiliation | external, internal_external |
| reviewer_expertise | qa_expert, subject_expert, unspecified |
| sa_member_type | faculty, staff, student |
| scheduled_email_status | pending, sent, failed, cancelled |
| stage_status | pending, in_progress, completed, returned_for_revision |
| timezone_choice | PK, EA, UK |

## 6. Related files

- `docs/schema.sql`: PostgreSQL DDL for the full structure (tables, enums, keys, constraints, indexes). Generated with `pg_dump -s` after `npx drizzle-kit push`.
- `lib/db/schema.ts`: the Drizzle source of truth for the schema. Regenerate this document and schema.sql after changing it.
