// Reference data extracted from Policy 030 (Appendix 3) and the official
// email/memo template document. This is data, not hardcoded logic, so it can
// be edited via the admin UI later without touching application code.

export const WORKFLOW_STAGE_TEMPLATE: {
  sequenceNumber: number;
  stageCode: string;
  title: string;
  ownerRole:
    | "DEAN_OR_ENTITY_HEAD"
    | "PROGRAMME_DIRECTOR"
    | "SAR_CHAIR"
    | "SA_GROUP_MEMBER"
    | "QARC_MEMBER"
    | "EXTERNAL_REVIEWER"
    | "REVIEW_TEAM_CHAIR"
    | "QAI_TEAM"
    | "PROVOST"
    | null;
  emailTemplateCode: string | null;
}[] = [
  // Steps 1-3 unchanged, per explicit instruction (2026-08-13 change request).
  { sequenceNumber: 1, stageCode: "INITIATE", title: "Initiate periodic programme review", ownerRole: "DEAN_OR_ENTITY_HEAD", emailTemplateCode: "T0" },
  { sequenceNumber: 2, stageCode: "SELECT_SA_GROUP", title: "Select self-assessment group", ownerRole: "DEAN_OR_ENTITY_HEAD", emailTemplateCode: null },
  { sequenceNumber: 3, stageCode: "SA_TRAINING", title: "Training of self-assessment group", ownerRole: "SAR_CHAIR", emailTemplateCode: "T1" },

  // From step 4 onward: updated 2026-08-13. No official "support/questions"
  // template was provided for step 4 — left without an automated email
  // rather than inventing wording (flagged to the admin).
  { sequenceNumber: 4, stageCode: "REPORT_REMINDER_1_SUPPORT", title: "First report reminder / support check-in", ownerRole: "SAR_CHAIR", emailTemplateCode: null },
  { sequenceNumber: 5, stageCode: "REPORT_REMINDER_2_NOMINATIONS", title: "Report + external reviewer nominations reminder", ownerRole: "SAR_CHAIR", emailTemplateCode: "T2" },
  { sequenceNumber: 6, stageCode: "QAI_REVIEW_REPORT", title: "QAI team reviews report", ownerRole: "QAI_TEAM", emailTemplateCode: null },
  { sequenceNumber: 7, stageCode: "RELEASE_REPORT_TO_QARC", title: "Release report to QARC", ownerRole: "SAR_CHAIR", emailTemplateCode: "T3" },
  { sequenceNumber: 8, stageCode: "EMAIL_VP_REVIEWER_NAMES", title: "Email VP about external reviewer names", ownerRole: "QAI_TEAM", emailTemplateCode: "T_VP_NOMINATION" },
  { sequenceNumber: 9, stageCode: "EXTERNAL_REVIEWERS_SELECTED", title: "External reviewers selected", ownerRole: "PROVOST", emailTemplateCode: "T5" },
  { sequenceNumber: 10, stageCode: "RELEASE_DOCS_TO_REVIEWERS", title: "Release documents to external review team", ownerRole: "QAI_TEAM", emailTemplateCode: "T6" },
  { sequenceNumber: 11, stageCode: "TRAIN_EXTERNAL_REVIEWERS", title: "Training of external review team", ownerRole: "EXTERNAL_REVIEWER", emailTemplateCode: null },
  { sequenceNumber: 12, stageCode: "SITE_VISIT", title: "Site visit", ownerRole: "REVIEW_TEAM_CHAIR", emailTemplateCode: null },
  { sequenceNumber: 13, stageCode: "PEER_REVIEW_REPORT", title: "Peer review report (PAR)", ownerRole: "REVIEW_TEAM_CHAIR", emailTemplateCode: null },
  { sequenceNumber: 14, stageCode: "SUBMIT_PAR_TO_DEAN", title: "Submit peer review report to Dean", ownerRole: "REVIEW_TEAM_CHAIR", emailTemplateCode: "T7" },
  { sequenceNumber: 15, stageCode: "DEAN_EVALUATE_RESPONSE_RIP", title: "Dean evaluates report, develops response & RIP", ownerRole: "DEAN_OR_ENTITY_HEAD", emailTemplateCode: null },
  { sequenceNumber: 16, stageCode: "QARC_SIGNOFF_PAR_RIP", title: "QARC sign-off on peer review report and RIP", ownerRole: "QARC_MEMBER", emailTemplateCode: "T9" },
  { sequenceNumber: 17, stageCode: "ANNUAL_MONITORING_Y1", title: "Annual self-monitoring — Year 1", ownerRole: "PROGRAMME_DIRECTOR", emailTemplateCode: "T8" },
  { sequenceNumber: 18, stageCode: "ANNUAL_MONITORING_Y2", title: "Annual self-monitoring — Year 2", ownerRole: "PROGRAMME_DIRECTOR", emailTemplateCode: "T8" },
  { sequenceNumber: 19, stageCode: "ANNUAL_MONITORING_Y3", title: "Annual self-monitoring — Year 3", ownerRole: "PROGRAMME_DIRECTOR", emailTemplateCode: "T8" },
  { sequenceNumber: 20, stageCode: "ANNUAL_MONITORING_Y4", title: "Annual self-monitoring — Year 4", ownerRole: "PROGRAMME_DIRECTOR", emailTemplateCode: "T8" },
  { sequenceNumber: 21, stageCode: "ANNUAL_MONITORING_Y5", title: "Annual self-monitoring — Year 5", ownerRole: "PROGRAMME_DIRECTOR", emailTemplateCode: "T8" },
];

// Removed per 2026-08-13 change request as obsolete: old GATHER_EVIDENCE,
// PREPARE_SAR, ESTABLISH_SCHEDULE, and PRESENT_TO_COUNCIL. Note:
// PRESENT_TO_COUNCIL corresponded to Policy 030's Academic Council
// presentation step (§4.5.1) — removing it from the tracked workflow does
// not mean AKU stops doing this institutionally, only that the app no
// longer tracks it as its own stage. Flagged for awareness.

export const EMAIL_TEMPLATES: {
  templateCode: string;
  name: string;
  triggerStageCode: string | null;
  subjectPattern: string;
  bodyPattern: string;
  senderRole: string;
  recipientRole: string;
  ccRoles: string[];
  requiredAttachments: string[];
  isDraftedNotOfficial?: boolean;
}[] = [
  {
    templateCode: "T0",
    name: "Initiation of periodic programme review",
    triggerStageCode: "INITIATE",
    subjectPattern: "Initiation of Periodic Programme Review — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nWe are writing to inform you that the {{program_name}} of {{entity_name}} is due for its periodic programme review as per the AKU Academic Quality Framework: Policies and Procedures (Policy 030). This review is conducted on a five-year cycle and begins with a self-assessment process, followed by external peer review, and thereafter annual self-monitoring of the resulting improvement plan.\n\nWe will shortly be in touch to schedule the self-assessment training for your programme's self-assessment group. In the meantime, kindly begin considering the composition of your self-assessment group (4-5 faculty members, 1-2 staff, and one student representative), chaired by the Programme Coordinator/Programme Director.\n\nIf you have any questions about the process ahead, please do not hesitate to get in touch.\n\nWe look forward to working with you through this review.",
    senderRole: "QAA_REGIONAL",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: ["QARC_CHAIR"],
    requiredAttachments: [],
    isDraftedNotOfficial: true,
  },
  {
    templateCode: "T1",
    name: "Email to entity about their SAR training",
    triggerStageCode: "SA_TRAINING",
    subjectPattern: "Self-Assessment Training — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nWe would like to inform you about the self-assessment training for {{program_name}} of {{entity_name}}. I am pleased to propose the orientation and training of the self-assessment group on {{training_date}}.\n\nAs you know, the Academic Quality Framework (AQF) describes the self-assessment group as being composed of 4-5 faculty members, 1-2 staff, and one student representative. The Programme Coordinator/Programme Director chairs the committee and is responsible for submitting the self-assessment report and improvement plan.\n\nKindly let us know if the proposed date is suitable and share the names of the self-assessment team appointed by Dean/Director by {{team_names_due_date}}.\n\nWe thank you and look forward to hearing from you soon.",
    senderRole: "QAA_REGIONAL",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: [],
    requiredAttachments: [],
  },
  {
    templateCode: "T2",
    name: "Memo to entity to submit SAR and list of appointments",
    triggerStageCode: "REPORT_REMINDER_2_NOMINATIONS",
    subjectPattern: "Self-Assessment Report (SAR) Submission & Appointment of External Peer Reviewers",
    bodyPattern:
      "MEMORANDUM\n\nTo: Dean/Director of {{entity_name}}\nFrom: Associate Vice Provost - QTL\nCc: SAR Chair, Programme Director, QAI_net Associate Director\n\nSubject: Self-Assessment Report (SAR) Submission & Appointment of the External Peer Reviewers\n\nAs you are aware your Self-Assessment of {{program_name}}, {{entity_name}} began with the Self-Assessment training conducted on {{training_date}}. The final Self-Assessment Report (SAR), post full faculty consultation and approval by you as Dean, is expected to be submitted by {{sar_due_date}}.\n\n[Full memo body per official template — completeness criteria, external reviewer selection criteria, and request for a nomination list of 5-6 potential reviewers by {{nomination_due_date}} to the QAI_net Directorate.]",
    senderRole: "ASSOC_VP_QTL",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: ["SAR_CHAIR", "PROGRAMME_DIRECTOR", "QAI_NET_DIRECTOR"],
    requiredAttachments: ["Guidance sheet on cyclical review", "Reviewer nomination table"],
  },
  {
    templateCode: "T3",
    name: "Email to QARC independent reviewer for completeness review",
    triggerStageCode: "RELEASE_REPORT_TO_QARC",
    subjectPattern: "SAR Completeness Review Requested — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nThank you for consenting to review the SAR report. Please find the following documents attached for the review of {{program_name}}, {{entity_name}} SAR 'Completeness'.\n\n- SAR report + list of evidences\n- Link of evidences\n- Checklist for 'Completeness' of the self-assessment report\n- Guidance Sheet: What Constitutes a Complete SAR\n- A Roadmap to Quality: Guidelines for Self-Assessment at programme level (Volume 1)\n- AKU Academic Quality Framework: policies and procedures\n\nWe look forward to receiving your comments on the report by {{comments_due_date}} at the latest.",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "QARC_MEMBER",
    ccRoles: [],
    requiredAttachments: [
      "SAR report + evidence list",
      "Completeness checklist",
      "Guidance sheet",
      "IUCEA Handbook Vol 1",
      "AQF Policy 030",
    ],
  },
  {
    templateCode: "T4",
    name: "Memo for incomplete SAR (minor/major revisions)",
    triggerStageCode: "RELEASE_REPORT_TO_QARC",
    subjectPattern: "Incomplete Self-Assessment Report (SAR) — {{program_name}}",
    bodyPattern:
      "MEMORANDUM\n\nTo: Entity Head\nFrom: Vice Provost, Network of Quality, Teaching and Learning\nCc: Chair of QARC, SAR Chair, Head of Programmes & Associate Director, QAI_net\n\nSubject: Incomplete self-assessment report (SAR) with Minor or Major revisions\n\nThank you for submitting your SAR for {{program_name}}. The SAR was reviewed independently by QARC members for completeness. QARC concluded that the SAR was not ready to proceed to the peer review stage.\n\n[Reviewer comments table, overall recommendation, and resubmission deadline {{resubmission_due_date}} per official template.]\n\nIf you have any questions, please do not hesitate to get in touch with the QTL Director.",
    senderRole: "VP_QTL",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: ["QARC_CHAIR", "SAR_CHAIR", "QAI_NET_DIRECTOR"],
    requiredAttachments: ["Reviewer comments"],
  },
  {
    templateCode: "T_VP_NOMINATION",
    name: "Email to Provost about external reviewer nominations",
    triggerStageCode: "EMAIL_VP_REVIEWER_NAMES",
    subjectPattern: "Appointment of Reviewers for {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nAs Provost you appoint the External Peer Reviewers for Programme reviews following the AKU Academic Quality Framework policy (030): i.e. one QA expert; one subject expert; one internal-external peer.\n\n[Comment from Provost thinking/discussion re nominations, and Dean's comments re nominations, if any.]\n\n[List of proposed reviewer names]\n\nPlease let me know if you are happy with the names proposed or have others you'd like included. We will then have letters prepared on your behalf to appoint the reviewers.\n\nThanks.",
    senderRole: "VP_QTL",
    recipientRole: "PROVOST",
    ccRoles: [],
    requiredAttachments: [],
  },
  {
    templateCode: "T5",
    name: "External Peer Review invitation letter",
    triggerStageCode: "EXTERNAL_REVIEWERS_SELECTED",
    subjectPattern: "Invitation to Serve as External Peer Reviewer — {{program_name}}",
    bodyPattern:
      "[On AKU letterhead]\n\nDear {{reviewer_name}},\n\nI am writing to invite you to serve as an external peer reviewer for a Review of the Aga Khan University's {{entity_name}} and {{program_name}}.\n\n[Full letter per official template — AQF policy 030 reference, panel composition, site-visit dates, logistics, and sign-off by the Provost.]",
    senderRole: "PROVOST",
    recipientRole: "EXTERNAL_REVIEWER",
    ccRoles: ["QARC_CHAIR", "VP_QTL", "DEAN_OR_ENTITY_HEAD", "SAR_CHAIR"],
    requiredAttachments: ["Draft Terms of Reference"],
  },
  {
    templateCode: "T6",
    name: "First email to confirmed external peer reviewers",
    triggerStageCode: "RELEASE_DOCS_TO_REVIEWERS",
    subjectPattern: "Programme Review Materials — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nThank you again for agreeing to serve as an external peer reviewer for the review of {{program_name}} and {{entity_name}}.\n\n[Full email per official template — SAR + improvement plan, AQF policy, IUCEA Handbook Vol 1 & 2, Roles and Responsibilities, ToRs, QARC ToRs, and site-visit dates.]",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "EXTERNAL_REVIEWER",
    ccRoles: [],
    requiredAttachments: [
      "SAR + improvement plan",
      "Evidence link",
      "AQF Policy 030",
      "IUCEA Handbook Vol 1 & 2",
      "Roles and Responsibilities of Peer Reviewers",
      "ToRs of External Peer Review Team",
      "QARC ToRs",
      "Guidance Sheet",
    ],
  },
  {
    templateCode: "T7",
    name: "Email to entity after PAR received",
    triggerStageCode: "SUBMIT_PAR_TO_DEAN",
    subjectPattern: "Draft Peer Review Report — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nThank you again to the SAR team for the open discussions and hospitality awarded to the external peer reviewers.\n\nThe draft report has been received by the Provost and we ask that you and the SAR team please provide any corrections ON FACTUAL ERRORS ONLY. If this can please be submitted by {{correction_due_date}} at the latest, the report will then be finalized. Thereafter you will be invited by the Provost to consider the recommendations and present your revised improvement plan to QARC.\n\nAs always, you can count on the support from the Network of Quality, Teaching and Learning for improvement in these areas.",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: [],
    requiredAttachments: [],
  },
  {
    templateCode: "T8",
    name: "Invitation to present revised improvement plan to QARC",
    triggerStageCode: "ANNUAL_MONITORING_Y1",
    subjectPattern: "Presentation of Improvement Plan Progress — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nIn accordance with clause 2.2.4 of the Terms of Reference (ToRs) of the university's Quality Assurance Review Committee (QARC), I am writing on behalf of the QARC Chair to invite you and your Academic Leads/Heads to present the self-monitoring annual progress on the improvement plan of {{program_name}}, {{entity_name}} at the QARC meeting on {{qarc_meeting_date}}.\n\n[Full email per official template — self-monitoring template attached, submission deadline {{template_due_date}}, presentation time slot.]\n\nMany thanks.",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "DEAN_OR_ENTITY_HEAD",
    ccRoles: [],
    requiredAttachments: ["QARC ToRs", "Self-monitoring progress template"],
  },
  {
    templateCode: "T9",
    name: "QARC member pre-read for RIP/SIP review",
    triggerStageCode: "QARC_SIGNOFF_PAR_RIP",
    subjectPattern: "Review Requested: Self-Monitoring Progress — {{program_name}}",
    bodyPattern:
      "{{greeting}}\n\nAs per our conversation to review the self-monitoring annual progress of the revised improvement plan, {{program_name}} and {{entity_name}} will be presenting progress at the upcoming QARC meeting on {{qarc_meeting_date}}.\n\n[Full email per official template — self-monitoring progress doc, RIP/SIP summary and evidence, PAR, prior SAR and prior improvement plans attached.]\n\nWe look forward to a productive discussion.",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "QARC_MEMBER",
    ccRoles: [],
    requiredAttachments: [
      "Self-monitoring progress document",
      "RIP/SIP summary and evidence",
      "PAR",
      "Prior SAR and improvement plans",
    ],
  },
  {
    templateCode: "T10",
    name: "QARC meeting agenda",
    triggerStageCode: null, // discretionary, not tied to a single stage
    subjectPattern: "QARC Meeting Agenda — {{qarc_meeting_date}}",
    bodyPattern:
      "{{greeting}}\n\nPlease find attached the QARC meeting agenda for the upcoming meeting to be held on {{qarc_meeting_date}}.\n\n[Full agenda list and Zoom connectivity details per official template.]",
    senderRole: "QAI_NET_DIRECTOR",
    recipientRole: "QARC_MEMBER",
    ccRoles: [],
    requiredAttachments: ["Agenda", "Prior meeting minutes"],
  },
];

// ---------------------------------------------------------------------------
// GENERIC REMINDER INTERVALS
//
// Policy 030 and the official templates specify fixed intervals for only a
// handful of stages, and even those are relative to a variable date (e.g.
// "1 month before SAR submission"), not a simple offset from a single
// deadline. Per an explicit admin decision (2026-08-13), every stage that
// has both a due date and an associated email template gets a generic
// 10/7/3/1-day-before reminder using that stage's own template, until a
// stage-specific interval is confirmed from official AKU guidance. This is
// a deliberate stand-in, not a claim that these numbers come from policy.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// REAL DIRECTOR / DEAN DIRECTORY
//
// Source: QAI_list_of_programme_name_directors-Updated_18-April-2024.xlsx
// (uploaded 2026-08-18). Only entries with a real, listed email address are
// included here — most rows in the source sheet don't have one, and I'm
// not inventing them. Used for (a) title-aware greetings ("Dear Dr Damji"
// instead of a generic first name) and (b) seeding real responsible-person
// assignments on the matching discipline groupings.
// ---------------------------------------------------------------------------

export const DIRECTOR_DIRECTORY: {
  title: string;
  firstName: string;
  lastName: string;
  position: string;
  email: string;
}[] = [
  { title: "Dr", firstName: "Tania", lastName: "Bubela", position: "Provost AKU", email: "tania.bubela@aku.edu" },
  { title: "Mr", firstName: "Faisal", lastName: "Notta", position: "QAI Director", email: "faisal.notta@aku.edu" },
  { title: "Dr", firstName: "Naveed", lastName: "Yousuf", position: "QARC Chair", email: "naveed.yousuf@aku.edu" },
  { title: "Dr", firstName: "Jane", lastName: "Rarieya", position: "VP QTL_net", email: "viceprovost.qtl@aku.edu" },
  { title: "Dr", firstName: "Karim", lastName: "Damji", position: "Dean, Medical College, Pakistan", email: "karim.damji@aku.edu" },
  { title: "Dr", firstName: "Ali", lastName: "Sadiq", position: "Programme Director, ASDH", email: "ali.sadiq@aku.edu" },
];

export function lookupDirector(email: string) {
  const normalized = email.trim().toLowerCase();
  return DIRECTOR_DIRECTORY.find((d) => d.email.toLowerCase() === normalized) ?? null;
}

// ---------------------------------------------------------------------------
// MILESTONE TEAM-OVERVIEW SCOPE
//
// Per explicit instruction (2026-08-18): the admin's cross-user milestone
// overview shows ONLY these three people, not every system user. The
// admin's own milestones still show separately in "Your milestones" — this
// list is deliberately just the three named people, nothing more.
// ---------------------------------------------------------------------------
export const MILESTONE_TEAM_OVERVIEW_EMAILS = [
  "angelus@aku.edu",
  "farah.naz@aku.edu",
  "lojvar.tufalonova2@aku.edu",
];

export const GENERIC_REMINDER_OFFSET_DAYS = [10, 7, 3, 1] as const;

// ---------------------------------------------------------------------------
// STAND-IN RECIPIENTS
//
// Real deans / SAR chairs / programme directors are not yet in the data
// (see PROGRAM_SEED_DATA — no contact info is provided there). Per an
// explicit admin decision (2026-08-13), automated reminders resolve to the
// regional QAA for the programme's region, cc'ing the administrator, as a
// stand-in until real per-programme contacts are supplied. This should be
// replaced once cycle-level role assignments (Dean, SAR Chair, etc.) are
// populated with real people.
// ---------------------------------------------------------------------------

export const REGION_REMINDER_CONTACT: Record<string, string> = {
  PK: "farah.naz@aku.edu",
  EA: "angelus@aku.edu",
};

export const ADMIN_REMINDER_CC = "adolatrahimsho@gmail.com";

// ---------------------------------------------------------------------------
// SUPERSEDED (2026-08-18): this 10-discipline-grouping placeholder list has
// been replaced by the real individual-programme data in
// QAI_Master_Dataset.xlsx (see scripts/seed-master-dataset.ts). Left here
// for reference only — no longer imported by scripts/seed.ts.
// ---------------------------------------------------------------------------
export const PROGRAM_SEED_DATA = [
  // ---------------------------------------------------------------------
  // Source: Review_Schedule.docx ("Annexure 2: QA Review Schedule
  // 2026-2029") — the only real dataset covering all entities/discipline
  // groupings. Each row is a DISCIPLINE GROUPING per Policy 030 §4.7
  // ("Periodic programme reviews will be implemented for groupings of
  // programmes, referred to as discipline groupings"), not an individual
  // programme — this is actually the correct official review unit.
  //
  // `level` and `yearOfCommencement` are not available in this source and
  // are left null rather than guessed. `scheduledReviewYear/Type` uses the
  // EARLIEST event listed for that row; where a row lists more than one
  // event in its earliest year (e.g. SAR and PAR both in 2027), both are
  // recorded in scheduledReviewType as a joined string. Later scheduled
  // events for the same row are not yet modeled (single next-due date per
  // cycle only) — noted as a known limitation.
  // ---------------------------------------------------------------------
  {
    name: "School of Nursing and Midwifery (BScN, MScN)",
    entityName: "School of Nursing and Midwifery",
    entityShortCode: "SONAM",
    region: "PK" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Pakistan. Annexure 2 row 1.",
    scheduledReviewYear: 2026,
    scheduledReviewType: "PAR",
  },
  {
    name: "Institute for Educational Development (B.Ed., MPhil-Ed)",
    entityName: "Institute for Educational Development",
    entityShortCode: "IED",
    region: "PK" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Pakistan. Annexure 2 row 2.",
    scheduledReviewYear: 2026,
    scheduledReviewType: "SAR",
  },
  {
    name: "Medical College (MHPM, MHPE, Epi&Bio, MSPH, MBBS, MPhil-BBS, MSc. Health Care Management, MSc. Bioethics)",
    entityName: "Medical College",
    entityShortCode: "MC",
    region: "PK" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Pakistan. Annexure 2 row 3 — heaviest review load (4 SARs in 2026 alone).",
    scheduledReviewYear: 2026,
    scheduledReviewType: "SAR (x4)",
  },
  {
    name: "Faculty of Arts and Sciences (BS)",
    entityName: "Faculty of Arts and Sciences",
    entityShortCode: "FAS",
    region: "PK" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Pakistan. Annexure 2 row 4.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR",
  },
  {
    name: "School of Nursing and Midwifery (APN, APM, Direct Entry)",
    entityName: "School of Nursing and Midwifery",
    entityShortCode: "SONAM",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Kenya. Annexure 2 row 5.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR",
  },
  {
    name: "Medical College (MBChB)",
    entityName: "Medical College",
    entityShortCode: "MC",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Kenya. Annexure 2 row 6.",
    scheduledReviewYear: 2028,
    scheduledReviewType: "SAR",
  },
  {
    name: "Graduate School of Media and Communications (MA, EMMLI, Masters of Strategic Communications)",
    entityName: "Graduate School of Media and Communications",
    entityShortCode: "GSMC",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Kenya. Annexure 2 row 7.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR",
  },
  {
    name: "School of Nursing and Midwifery (BScM, APN, APM, Direct Entry)",
    entityName: "School of Nursing and Midwifery",
    entityShortCode: "SONAM",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Tanzania. Annexure 2 row 8.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR",
  },
  {
    name: "Medical College (Obstetrics and Gynaecology, PAEDs, Internal Medicine, General Surgery)",
    entityName: "Medical College",
    entityShortCode: "MC",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Tanzania. Annexure 2 row 9 — SAR and PAR both listed in 2027.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR, PAR",
  },
  {
    name: "Institute for Educational Development (M-Ed. Full time)",
    entityName: "Institute for Educational Development",
    entityShortCode: "IED",
    region: "EA" as const,
    level: null,
    yearOfCommencement: null,
    note: "Discipline grouping, Tanzania. Annexure 2 row 10.",
    scheduledReviewYear: 2027,
    scheduledReviewType: "SAR",
  },
];
