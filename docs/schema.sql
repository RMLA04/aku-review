--
-- PostgreSQL database dump
--

\restrict p0UmrC4EpCML53qfRvLsTZaWu41HVX4RhIjj5hxcD2U31nBsfVJVzTc7wqUbuOk

-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: artifact_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.artifact_status AS ENUM (
    'draft',
    'submitted',
    'under_review',
    'returned',
    'accepted'
);


--
-- Name: artifact_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.artifact_type AS ENUM (
    'SAR',
    'PAR',
    'IMPROVEMENT_PLAN_ENTRY',
    'DEAN_RESPONSE',
    'QARC_COMMENTARY',
    'NOMINATION_GRID',
    'SITE_VISIT_ITINERARY',
    'QARC_MEETING_MINUTES',
    'QARC_MEETING_AGENDA',
    'MEMO',
    'OTHER'
);


--
-- Name: cycle_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.cycle_role AS ENUM (
    'DEAN_OR_ENTITY_HEAD',
    'PROGRAMME_DIRECTOR',
    'SAR_CHAIR',
    'SA_GROUP_MEMBER',
    'QARC_MEMBER',
    'EXTERNAL_REVIEWER',
    'REVIEW_TEAM_CHAIR',
    'QAI_TEAM',
    'PROVOST'
);


--
-- Name: cycle_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.cycle_status AS ENUM (
    'active',
    'completed',
    'overdue'
);


--
-- Name: email_send_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.email_send_status AS ENUM (
    'sent',
    'failed',
    'pending'
);


--
-- Name: milestone_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.milestone_status AS ENUM (
    'not_started',
    'in_progress',
    'completed'
);


--
-- Name: persistent_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.persistent_role AS ENUM (
    'ADMIN',
    'PROVOST',
    'VP_QTL',
    'ASSOC_VP_QTL',
    'QARC_CHAIR',
    'QAI_NET_DIRECTOR',
    'QAA_REGIONAL',
    'QARC_MEMBER',
    'ENTITY_USER'
);


--
-- Name: region; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.region AS ENUM (
    'PK',
    'EA',
    'UK'
);


--
-- Name: reminder_rule_timing; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reminder_rule_timing AS ENUM (
    'before',
    'on',
    'after'
);


--
-- Name: review_mode; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.review_mode AS ENUM (
    'single',
    'cluster'
);


--
-- Name: reviewer_affiliation; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reviewer_affiliation AS ENUM (
    'external',
    'internal_external'
);


--
-- Name: reviewer_expertise; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reviewer_expertise AS ENUM (
    'qa_expert',
    'subject_expert',
    'unspecified'
);


--
-- Name: sa_member_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.sa_member_type AS ENUM (
    'faculty',
    'staff',
    'student'
);


--
-- Name: scheduled_email_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.scheduled_email_status AS ENUM (
    'pending',
    'sent',
    'failed',
    'cancelled'
);


--
-- Name: stage_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stage_status AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'returned_for_revision'
);


--
-- Name: timezone_choice; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.timezone_choice AS ENUM (
    'PK',
    'EA',
    'UK'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: artifacts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.artifacts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    workflow_stage_id uuid,
    artifact_type public.artifact_type NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    file_url text,
    file_name text,
    file_mime_type text,
    file_size_bytes integer,
    file_content_base64 text,
    status public.artifact_status DEFAULT 'draft'::public.artifact_status NOT NULL,
    submitted_by_user_id uuid,
    submitted_at timestamp without time zone,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid,
    actor_user_id uuid,
    action text NOT NULL,
    entity_type text,
    entity_id uuid,
    metadata jsonb,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: cycle_role_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cycle_role_assignments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    role public.cycle_role NOT NULL,
    user_id uuid,
    external_name text,
    external_email text,
    sa_member_type public.sa_member_type,
    reviewer_affiliation public.reviewer_affiliation,
    reviewer_expertise public.reviewer_expertise,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: email_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid,
    template_id uuid,
    triggered_by_stage_id uuid,
    triggered_by_user_id uuid,
    recipients jsonb NOT NULL,
    cc jsonb DEFAULT '[]'::jsonb,
    subject text NOT NULL,
    body text NOT NULL,
    send_status public.email_send_status DEFAULT 'pending'::public.email_send_status NOT NULL,
    failure_reason text,
    sent_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: email_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    template_code text NOT NULL,
    name text NOT NULL,
    trigger_stage_code text,
    subject_pattern text NOT NULL,
    body_pattern text NOT NULL,
    sender_role text,
    recipient_role text,
    cc_roles jsonb DEFAULT '[]'::jsonb,
    required_attachments jsonb DEFAULT '[]'::jsonb,
    active boolean DEFAULT true NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: improvement_plan_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.improvement_plan_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    sequence_number integer NOT NULL,
    good_practice_or_recommendation text,
    intended_outcomes text,
    weakness_area_cell integer,
    action_smart text,
    target_date timestamp without time zone,
    action_by_role text,
    reported_to_role text,
    evaluation_evidence text,
    submitted_at timestamp without time zone,
    presented_to_qarc_at timestamp without time zone
);


--
-- Name: milestone_feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.milestone_feedback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    milestone_id uuid NOT NULL,
    author_user_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: milestone_subtasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.milestone_subtasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    milestone_id uuid NOT NULL,
    title text NOT NULL,
    deadline timestamp without time zone,
    completed boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    completed_at timestamp without time zone
);


--
-- Name: milestones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text,
    owner_user_id uuid NOT NULL,
    program_id uuid,
    deadline timestamp without time zone,
    status public.milestone_status DEFAULT 'not_started'::public.milestone_status NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    completed_at timestamp without time zone
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    program_id uuid,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: programs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.programs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    entity_name text NOT NULL,
    entity_short_code text,
    level text,
    year_of_commencement integer,
    region public.region NOT NULL,
    discipline_grouping_id uuid,
    review_mode public.review_mode DEFAULT 'single'::public.review_mode NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: qarc_annual_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_annual_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    year integer NOT NULL,
    report_url text
);


--
-- Name: qarc_meeting_agenda_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_meeting_agenda_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    qarc_meeting_id uuid NOT NULL,
    item_number integer NOT NULL,
    title text NOT NULL,
    review_cycle_id uuid,
    attachment_artifact_id uuid
);


--
-- Name: qarc_meeting_attendance; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_meeting_attendance (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    qarc_member_id uuid NOT NULL,
    meeting_label text NOT NULL,
    meeting_date timestamp without time zone,
    present boolean
);


--
-- Name: qarc_meetings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_meetings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    meeting_date timestamp without time zone NOT NULL,
    timezone_note text,
    zoom_link text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: qarc_meetings_reference; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_meetings_reference (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    meeting_label text NOT NULL,
    meeting_date timestamp without time zone,
    agenda text,
    minutes_url text,
    action_items text
);


--
-- Name: qarc_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    entity text,
    join_date timestamp without time zone,
    retirement_date timestamp without time zone,
    appointment_letter_url text,
    status text
);


--
-- Name: qarc_report_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qarc_report_reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_name text NOT NULL,
    report_type text,
    entity text,
    program text,
    review_month timestamp without time zone,
    comments text
);


--
-- Name: reminder_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reminder_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    workflow_stage_id uuid NOT NULL,
    reminder_rule_id uuid,
    scheduled_for timestamp without time zone NOT NULL,
    sent_at timestamp without time zone,
    recipient_email text,
    status public.email_send_status DEFAULT 'pending'::public.email_send_status NOT NULL,
    failure_reason text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: reminder_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reminder_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    stage_code text NOT NULL,
    timing public.reminder_rule_timing NOT NULL,
    offset_days integer DEFAULT 0 NOT NULL,
    template_code text NOT NULL,
    label text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    source_note text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: review_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review_cycles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id uuid NOT NULL,
    cycle_number integer DEFAULT 1 NOT NULL,
    start_date timestamp without time zone,
    sar_due_date timestamp without time zone,
    target_completion_date timestamp without time zone,
    scheduled_review_year integer,
    scheduled_review_type text,
    status public.cycle_status DEFAULT 'active'::public.cycle_status NOT NULL,
    current_stage_sequence integer DEFAULT 1 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: reviewer_nominations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviewer_nominations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    nominee_name text NOT NULL,
    designation text,
    contact_email text,
    cv_attached boolean DEFAULT false NOT NULL,
    nomination_reason text,
    conflict_of_interest_notes text,
    status text DEFAULT 'proposed'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: scheduled_emails; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scheduled_emails (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    workflow_stage_id uuid,
    template_id uuid,
    subject text NOT NULL,
    body text NOT NULL,
    recipient_to jsonb NOT NULL,
    recipient_cc jsonb DEFAULT '[]'::jsonb,
    attachment_artifact_ids jsonb DEFAULT '[]'::jsonb,
    scheduled_for_utc timestamp without time zone NOT NULL,
    sender_timezone public.timezone_choice NOT NULL,
    recipient_timezone public.timezone_choice,
    status public.scheduled_email_status DEFAULT 'pending'::public.scheduled_email_status NOT NULL,
    created_by_user_id uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    sent_at timestamp without time zone,
    failure_reason text
);


--
-- Name: stage_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stage_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    workflow_stage_id uuid NOT NULL,
    author_user_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    persistent_role public.persistent_role NOT NULL,
    region public.region,
    active boolean DEFAULT true NOT NULL,
    must_change_password boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: workflow_stages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.workflow_stages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    review_cycle_id uuid NOT NULL,
    sequence_number integer NOT NULL,
    stage_code text NOT NULL,
    title text NOT NULL,
    owner_role public.cycle_role,
    status public.stage_status DEFAULT 'pending'::public.stage_status NOT NULL,
    due_at timestamp without time zone,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    overdue_dismissed_at timestamp without time zone
);


--
-- Name: artifacts artifacts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.artifacts
    ADD CONSTRAINT artifacts_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: cycle_role_assignments cycle_role_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cycle_role_assignments
    ADD CONSTRAINT cycle_role_assignments_pkey PRIMARY KEY (id);


--
-- Name: email_events email_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_events
    ADD CONSTRAINT email_events_pkey PRIMARY KEY (id);


--
-- Name: email_templates email_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT email_templates_pkey PRIMARY KEY (id);


--
-- Name: email_templates email_templates_template_code_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT email_templates_template_code_unique UNIQUE (template_code);


--
-- Name: improvement_plan_entries improvement_plan_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.improvement_plan_entries
    ADD CONSTRAINT improvement_plan_entries_pkey PRIMARY KEY (id);


--
-- Name: milestone_feedback milestone_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestone_feedback
    ADD CONSTRAINT milestone_feedback_pkey PRIMARY KEY (id);


--
-- Name: milestone_subtasks milestone_subtasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestone_subtasks
    ADD CONSTRAINT milestone_subtasks_pkey PRIMARY KEY (id);


--
-- Name: milestones milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestones
    ADD CONSTRAINT milestones_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_token_unique UNIQUE (token);


--
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- Name: qarc_annual_reports qarc_annual_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_annual_reports
    ADD CONSTRAINT qarc_annual_reports_pkey PRIMARY KEY (id);


--
-- Name: qarc_meeting_agenda_items qarc_meeting_agenda_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_agenda_items
    ADD CONSTRAINT qarc_meeting_agenda_items_pkey PRIMARY KEY (id);


--
-- Name: qarc_meeting_attendance qarc_meeting_attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_attendance
    ADD CONSTRAINT qarc_meeting_attendance_pkey PRIMARY KEY (id);


--
-- Name: qarc_meetings qarc_meetings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meetings
    ADD CONSTRAINT qarc_meetings_pkey PRIMARY KEY (id);


--
-- Name: qarc_meetings_reference qarc_meetings_reference_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meetings_reference
    ADD CONSTRAINT qarc_meetings_reference_pkey PRIMARY KEY (id);


--
-- Name: qarc_members qarc_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_members
    ADD CONSTRAINT qarc_members_pkey PRIMARY KEY (id);


--
-- Name: qarc_report_reviews qarc_report_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_report_reviews
    ADD CONSTRAINT qarc_report_reviews_pkey PRIMARY KEY (id);


--
-- Name: reminder_log reminder_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_log
    ADD CONSTRAINT reminder_log_pkey PRIMARY KEY (id);


--
-- Name: reminder_rules reminder_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_rules
    ADD CONSTRAINT reminder_rules_pkey PRIMARY KEY (id);


--
-- Name: review_cycles review_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cycles
    ADD CONSTRAINT review_cycles_pkey PRIMARY KEY (id);


--
-- Name: reviewer_nominations reviewer_nominations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviewer_nominations
    ADD CONSTRAINT reviewer_nominations_pkey PRIMARY KEY (id);


--
-- Name: scheduled_emails scheduled_emails_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_emails
    ADD CONSTRAINT scheduled_emails_pkey PRIMARY KEY (id);


--
-- Name: stage_notes stage_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stage_notes
    ADD CONSTRAINT stage_notes_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: workflow_stages workflow_stages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workflow_stages
    ADD CONSTRAINT workflow_stages_pkey PRIMARY KEY (id);


--
-- Name: artifacts artifacts_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.artifacts
    ADD CONSTRAINT artifacts_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: artifacts artifacts_submitted_by_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.artifacts
    ADD CONSTRAINT artifacts_submitted_by_user_id_users_id_fk FOREIGN KEY (submitted_by_user_id) REFERENCES public.users(id);


--
-- Name: artifacts artifacts_workflow_stage_id_workflow_stages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.artifacts
    ADD CONSTRAINT artifacts_workflow_stage_id_workflow_stages_id_fk FOREIGN KEY (workflow_stage_id) REFERENCES public.workflow_stages(id);


--
-- Name: audit_logs audit_logs_actor_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_user_id_users_id_fk FOREIGN KEY (actor_user_id) REFERENCES public.users(id);


--
-- Name: audit_logs audit_logs_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE SET NULL;


--
-- Name: cycle_role_assignments cycle_role_assignments_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cycle_role_assignments
    ADD CONSTRAINT cycle_role_assignments_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: cycle_role_assignments cycle_role_assignments_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cycle_role_assignments
    ADD CONSTRAINT cycle_role_assignments_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: email_events email_events_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_events
    ADD CONSTRAINT email_events_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: email_events email_events_template_id_email_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_events
    ADD CONSTRAINT email_events_template_id_email_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.email_templates(id);


--
-- Name: email_events email_events_triggered_by_stage_id_workflow_stages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_events
    ADD CONSTRAINT email_events_triggered_by_stage_id_workflow_stages_id_fk FOREIGN KEY (triggered_by_stage_id) REFERENCES public.workflow_stages(id);


--
-- Name: email_events email_events_triggered_by_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_events
    ADD CONSTRAINT email_events_triggered_by_user_id_users_id_fk FOREIGN KEY (triggered_by_user_id) REFERENCES public.users(id);


--
-- Name: improvement_plan_entries improvement_plan_entries_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.improvement_plan_entries
    ADD CONSTRAINT improvement_plan_entries_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: milestone_feedback milestone_feedback_author_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestone_feedback
    ADD CONSTRAINT milestone_feedback_author_user_id_users_id_fk FOREIGN KEY (author_user_id) REFERENCES public.users(id);


--
-- Name: milestone_feedback milestone_feedback_milestone_id_milestones_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestone_feedback
    ADD CONSTRAINT milestone_feedback_milestone_id_milestones_id_fk FOREIGN KEY (milestone_id) REFERENCES public.milestones(id) ON DELETE CASCADE;


--
-- Name: milestone_subtasks milestone_subtasks_milestone_id_milestones_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestone_subtasks
    ADD CONSTRAINT milestone_subtasks_milestone_id_milestones_id_fk FOREIGN KEY (milestone_id) REFERENCES public.milestones(id) ON DELETE CASCADE;


--
-- Name: milestones milestones_owner_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestones
    ADD CONSTRAINT milestones_owner_user_id_users_id_fk FOREIGN KEY (owner_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: milestones milestones_program_id_programs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.milestones
    ADD CONSTRAINT milestones_program_id_programs_id_fk FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_program_id_programs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_program_id_programs_id_fk FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: password_reset_tokens password_reset_tokens_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: qarc_meeting_agenda_items qarc_meeting_agenda_items_attachment_artifact_id_artifacts_id_f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_agenda_items
    ADD CONSTRAINT qarc_meeting_agenda_items_attachment_artifact_id_artifacts_id_f FOREIGN KEY (attachment_artifact_id) REFERENCES public.artifacts(id);


--
-- Name: qarc_meeting_agenda_items qarc_meeting_agenda_items_qarc_meeting_id_qarc_meetings_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_agenda_items
    ADD CONSTRAINT qarc_meeting_agenda_items_qarc_meeting_id_qarc_meetings_id_fk FOREIGN KEY (qarc_meeting_id) REFERENCES public.qarc_meetings(id) ON DELETE CASCADE;


--
-- Name: qarc_meeting_agenda_items qarc_meeting_agenda_items_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_agenda_items
    ADD CONSTRAINT qarc_meeting_agenda_items_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id);


--
-- Name: qarc_meeting_attendance qarc_meeting_attendance_qarc_member_id_qarc_members_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qarc_meeting_attendance
    ADD CONSTRAINT qarc_meeting_attendance_qarc_member_id_qarc_members_id_fk FOREIGN KEY (qarc_member_id) REFERENCES public.qarc_members(id) ON DELETE CASCADE;


--
-- Name: reminder_log reminder_log_reminder_rule_id_reminder_rules_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_log
    ADD CONSTRAINT reminder_log_reminder_rule_id_reminder_rules_id_fk FOREIGN KEY (reminder_rule_id) REFERENCES public.reminder_rules(id);


--
-- Name: reminder_log reminder_log_workflow_stage_id_workflow_stages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_log
    ADD CONSTRAINT reminder_log_workflow_stage_id_workflow_stages_id_fk FOREIGN KEY (workflow_stage_id) REFERENCES public.workflow_stages(id) ON DELETE CASCADE;


--
-- Name: review_cycles review_cycles_program_id_programs_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cycles
    ADD CONSTRAINT review_cycles_program_id_programs_id_fk FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- Name: reviewer_nominations reviewer_nominations_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviewer_nominations
    ADD CONSTRAINT reviewer_nominations_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: scheduled_emails scheduled_emails_created_by_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_emails
    ADD CONSTRAINT scheduled_emails_created_by_user_id_users_id_fk FOREIGN KEY (created_by_user_id) REFERENCES public.users(id);


--
-- Name: scheduled_emails scheduled_emails_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_emails
    ADD CONSTRAINT scheduled_emails_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- Name: scheduled_emails scheduled_emails_template_id_email_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_emails
    ADD CONSTRAINT scheduled_emails_template_id_email_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.email_templates(id);


--
-- Name: scheduled_emails scheduled_emails_workflow_stage_id_workflow_stages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_emails
    ADD CONSTRAINT scheduled_emails_workflow_stage_id_workflow_stages_id_fk FOREIGN KEY (workflow_stage_id) REFERENCES public.workflow_stages(id);


--
-- Name: stage_notes stage_notes_author_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stage_notes
    ADD CONSTRAINT stage_notes_author_user_id_users_id_fk FOREIGN KEY (author_user_id) REFERENCES public.users(id);


--
-- Name: stage_notes stage_notes_workflow_stage_id_workflow_stages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stage_notes
    ADD CONSTRAINT stage_notes_workflow_stage_id_workflow_stages_id_fk FOREIGN KEY (workflow_stage_id) REFERENCES public.workflow_stages(id) ON DELETE CASCADE;


--
-- Name: workflow_stages workflow_stages_review_cycle_id_review_cycles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workflow_stages
    ADD CONSTRAINT workflow_stages_review_cycle_id_review_cycles_id_fk FOREIGN KEY (review_cycle_id) REFERENCES public.review_cycles(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict p0UmrC4EpCML53qfRvLsTZaWu41HVX4RhIjj5hxcD2U31nBsfVJVzTc7wqUbuOk

