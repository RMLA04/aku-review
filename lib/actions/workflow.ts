"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  workflowStages,
  reviewCycles,
  emailTemplates,
  programs,
  cycleRoleAssignments,
  artifacts,
  users,
  scheduledEmails,
  stageNotes,
  notifications,
} from "@/lib/db/schema";
import { eq, and, asc, desc } from "drizzle-orm";
import { auth, canManageProgram } from "@/lib/auth";
import { sendTrackedEmail, renderTemplate } from "@/lib/email/send";
import { EMAIL_TEMPLATES } from "@/lib/db/seed-data";
import { resolveReminderRecipients } from "@/lib/reminders/recipients";
import { buildGreeting } from "@/lib/utils/greeting";
import { localDateTimeToUtc } from "@/lib/utils/timezone";

async function requireManageAccess(programId: string) {
  const session = await auth();
  const user = session?.user as { role: string; region: string | null; id: string; name?: string | null } | undefined;
  if (!user) throw new Error("Not authenticated.");

  const [program] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
  if (!program) throw new Error("Programme not found.");

  if (!canManageProgram(user.role as any, user.region, program.region)) {
    throw new Error("You do not have permission to manage this programme.");
  }

  return { user, program };
}

/**
 * Marks the current stage complete and activates the next one. This is a
 * manual, human-triggered action — the system never auto-advances a stage
 * without someone confirming the work is actually done. Also sends a
 * short, system-generated notification to whoever is responsible for the
 * newly-activated stage, summarizing what was just completed and what's
 * needed next. This is NOT one of the official AKU templates — it's
 * clearly framed as a system notification, not an institutional
 * communication.
 */
export async function advanceStage(
  reviewCycleId: string,
  stageId: string,
  programId: string,
  explicitNextAssignment?: { userId?: string; externalName?: string; externalEmail?: string }
) {
  const { user, program } = await requireManageAccess(programId);

  const stages = await db
    .select()
    .from(workflowStages)
    .where(eq(workflowStages.reviewCycleId, reviewCycleId))
    .orderBy(asc(workflowStages.sequenceNumber));

  const current = stages.find((s) => s.id === stageId);
  if (!current) throw new Error("Stage not found.");

  await db
    .update(workflowStages)
    .set({ status: "completed", completedAt: new Date() })
    .where(eq(workflowStages.id, stageId));

  const next = stages.find((s) => s.sequenceNumber === current.sequenceNumber + 1);
  if (next) {
    await db
      .update(workflowStages)
      .set({ status: "in_progress", startedAt: new Date() })
      .where(eq(workflowStages.id, next.id));

    await db
      .update(reviewCycles)
      .set({ currentStageSequence: next.sequenceNumber })
      .where(eq(reviewCycles.id, reviewCycleId));

    // If the person completing this step explicitly picked who's next,
    // record that assignment now (preserving history, as always) and use
    // "assigned you" framing. Otherwise fall back to whatever's already
    // assigned, or the regional stand-in, with generic "your turn" wording.
    let wasExplicitlyAssigned = false;
    if (next.ownerRole && explicitNextAssignment && (explicitNextAssignment.userId || explicitNextAssignment.externalName)) {
      await db.insert(cycleRoleAssignments).values({
        reviewCycleId,
        role: next.ownerRole,
        userId: explicitNextAssignment.userId || null,
        externalName: explicitNextAssignment.externalName || null,
        externalEmail: explicitNextAssignment.externalEmail || null,
      });
      wasExplicitlyAssigned = true;
    }

    // --- Notification to the next stage's responsible person ---
    if (next.ownerRole) {
      const assignments = await db
        .select()
        .from(cycleRoleAssignments)
        .where(
          and(eq(cycleRoleAssignments.reviewCycleId, reviewCycleId), eq(cycleRoleAssignments.role, next.ownerRole))
        )
        .orderBy(desc(cycleRoleAssignments.createdAt))
        .limit(1);

      const assignment = assignments[0];
      let recipientEmail: string | null = null;

      if (assignment?.userId) {
        const [assignedUser] = await db.select().from(users).where(eq(users.id, assignment.userId)).limit(1);
        recipientEmail = assignedUser?.email ?? null;
      } else if (assignment?.externalEmail) {
        recipientEmail = assignment.externalEmail;
      } else {
        const stand_in = resolveReminderRecipients(program.region);
        recipientEmail = stand_in.to[0] ?? null;
      }

      if (recipientEmail) {
        const subject = wasExplicitlyAssigned
          ? `You've been assigned: ${next.title} — ${program.name}`
          : `Action needed: ${next.title} — ${program.name}`;
        const body = wasExplicitlyAssigned
          ? `${buildGreeting(recipientEmail)}\n\n${user.name ?? "A colleague"} completed "${current.title}" for ${program.name} and has assigned you to the next step:\n\n"${next.title}"\n\nPlease log in to the review system for full details.\n\n— Automated notification, AKU Programme Review System`
          : `${buildGreeting(recipientEmail)}\n\n${user.name ?? "A colleague"} has completed "${current.title}" for ${program.name}. The review has now moved to the next step:\n\n"${next.title}"\n\nThis is now your turn to action. Please log in to the review system for full details.\n\n— Automated notification, AKU Programme Review System`;

        await sendTrackedEmail({
          to: [recipientEmail],
          subject,
          body,
          reviewCycleId,
          triggeredByStageId: next.id,
          triggeredByUserId: user.id,
        });

        // Also create an in-app notification, but only if the recipient is
        // an actual system user (external deans/reviewers can't log in to
        // see a dashboard, so email is all they get).
        const [recipientAsSystemUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, recipientEmail))
          .limit(1);

        if (recipientAsSystemUser) {
          await db.insert(notifications).values({
            userId: recipientAsSystemUser.id,
            title: wasExplicitlyAssigned ? `Assigned to you: ${next.title}` : `Your turn: ${next.title}`,
            body: wasExplicitlyAssigned
              ? `${user.name ?? "A colleague"} completed "${current.title}" for ${program.name} and assigned you to "${next.title}".`
              : `${user.name ?? "A colleague"} completed "${current.title}" for ${program.name}. It's now your turn on "${next.title}".`,
            programId: program.id,
          });
        }
      }
    }
  } else {
    await db
      .update(reviewCycles)
      .set({ status: "completed" })
      .where(eq(reviewCycles.id, reviewCycleId));
  }

  revalidatePath(`/programs/${programId}`);
  revalidatePath("/dashboard");
}

/**
 * Sets or updates a workflow stage's due date. This is a manual, explicit
 * action — the system does not invent deadlines. For the one stage where
 * Policy 030 gives a fixed rule (SAR due 4 months after cycle start), the
 * UI offers that as a suggested default, but the user confirms it.
 */
export async function setStageDueDate(
  stageId: string,
  programId: string,
  dueDateIso: string
) {
  await requireManageAccess(programId);

  const dueDate = new Date(dueDateIso);
  if (isNaN(dueDate.getTime())) {
    throw new Error("Invalid date.");
  }

  await db.update(workflowStages).set({ dueAt: dueDate }).where(eq(workflowStages.id, stageId));

  revalidatePath(`/programs/${programId}`);
  revalidatePath("/dashboard");
}
/**
 * Prepares an email for review/editing WITHOUT sending it. Renders the
 * template with a personalized greeting derived from the recipient's
 * email, and returns the editable subject/body plus the list of documents
 * available to optionally attach. Nothing is sent or logged at this step.
 */
export async function composeStageEmail(
  programId: string,
  stageId: string,
  templateCode: string,
  recipientEmail: string
) {
  const { program } = await requireManageAccess(programId);

  const [templateRow] = await db
    .select()
    .from(emailTemplates)
    .where(eq(emailTemplates.templateCode, templateCode))
    .limit(1);

  const fallback = EMAIL_TEMPLATES.find((t) => t.templateCode === templateCode);
  const subjectPattern = templateRow?.subjectPattern ?? fallback?.subjectPattern ?? "";
  const bodyPattern = templateRow?.bodyPattern ?? fallback?.bodyPattern ?? "";

  const allUsers = await db.select().from(users);
  const vars = {
    program_name: program.name,
    entity_name: program.entityName,
    greeting: buildGreeting(recipientEmail, allUsers),
  };

  const subject = renderTemplate(subjectPattern, vars);
  const body = renderTemplate(bodyPattern, vars);

  const documents = await db.select().from(artifacts).where(eq(artifacts.workflowStageId, stageId));
  const availableAttachments = documents
    .filter((d) => d.fileName)
    .map((d) => ({ id: d.id, fileName: d.fileName! }));

  return { subject, body, availableAttachments };
}

/**
 * Sends an already-composed (and possibly hand-edited) email immediately.
 * Only the explicitly checked attachment IDs are included — uploaded
 * documents are never sent unless the user opts in for that send.
 */
export async function sendComposedEmail(
  reviewCycleId: string,
  stageId: string,
  programId: string,
  input: { to: string; cc?: string; subject: string; body: string; attachmentIds: string[]; templateCode?: string }
) {
  const { user } = await requireManageAccess(programId);

  if (!input.to) throw new Error("A recipient email address is required.");

  const ccList = input.cc
    ? input.cc
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean)
    : [];

  let attachments: { filename: string; contentBase64: string }[] | undefined;
  if (input.attachmentIds.length > 0) {
    const docs = await db.select().from(artifacts).where(eq(artifacts.workflowStageId, stageId));
    attachments = docs
      .filter((d) => input.attachmentIds.includes(d.id) && d.fileContentBase64 && d.fileName)
      .map((d) => ({ filename: d.fileName!, contentBase64: d.fileContentBase64! }));
  }

  let templateId: string | undefined;
  if (input.templateCode) {
    const [t] = await db.select().from(emailTemplates).where(eq(emailTemplates.templateCode, input.templateCode)).limit(1);
    templateId = t?.id;
  }

  const result = await sendTrackedEmail({
    to: [input.to],
    cc: ccList,
    subject: input.subject,
    body: input.body,
    reviewCycleId,
    templateId,
    triggeredByStageId: stageId,
    triggeredByUserId: user.id,
    attachments,
  });

  revalidatePath(`/programs/${programId}`);
  return result;
}

/**
 * Schedules an already-composed email for later sending. `dateLocal` and
 * `timeLocal` are interpreted in `senderTimezone` (PK/EA/UK — the only
 * three in use) and converted to a UTC instant for storage, which is the
 * single source of truth for when it actually goes out. Requires a
 * periodic job to process — see scripts/process-scheduled-emails.ts.
 */
export async function scheduleComposedEmail(
  reviewCycleId: string,
  stageId: string,
  programId: string,
  input: {
    to: string;
    cc?: string;
    subject: string;
    body: string;
    attachmentIds: string[];
    templateCode?: string;
    dateLocal: string; // "YYYY-MM-DD"
    timeLocal: string; // "HH:MM"
    senderTimezone: "PK" | "EA" | "UK";
    recipientTimezone?: "PK" | "EA" | "UK";
  }
) {
  const { user } = await requireManageAccess(programId);

  if (!input.to) throw new Error("A recipient email address is required.");
  if (!input.dateLocal || !input.timeLocal) throw new Error("Date and time are required.");

  const ccList = input.cc
    ? input.cc
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean)
    : [];

  const scheduledForUtc = localDateTimeToUtc(input.dateLocal, input.timeLocal, input.senderTimezone);
  if (isNaN(scheduledForUtc.getTime())) throw new Error("Invalid date/time.");

  let templateId: string | undefined;
  if (input.templateCode) {
    const [t] = await db.select().from(emailTemplates).where(eq(emailTemplates.templateCode, input.templateCode)).limit(1);
    templateId = t?.id;
  }

  await db.insert(scheduledEmails).values({
    reviewCycleId,
    workflowStageId: stageId,
    templateId,
    subject: input.subject,
    body: input.body,
    recipientTo: [input.to],
    recipientCc: ccList,
    attachmentArtifactIds: input.attachmentIds,
    scheduledForUtc,
    senderTimezone: input.senderTimezone,
    recipientTimezone: input.recipientTimezone ?? null,
    status: "pending",
    createdByUserId: user.id,
  });

  revalidatePath(`/programs/${programId}`);
}

/**
 * Assigns (or reassigns) the responsible person for a given cycle role.
 * This INSERTS a new row rather than updating in place — the previous
 * assignment is preserved for audit history, and reminder recipient
 * resolution always uses the most recent row for that role.
 */
/**
 * Sends the "you've been assigned" email + in-app notification to whoever
 * was just assigned a cycle role — shared by both the advance-stage flow
 * and the standalone assign/change-responsible-person control, so neither
 * path can silently skip notifying the person. Resolves the recipient
 * from the assignment input directly (not by re-reading the DB), since
 * the caller already knows exactly who was just assigned.
 */
async function notifyAssignment(
  reviewCycleId: string,
  programId: string,
  stageTitle: string,
  actorName: string | null | undefined,
  input: { userId?: string; externalName?: string; externalEmail?: string }
) {
  let recipientEmail: string | null = null;

  if (input.userId) {
    const [assignedUser] = await db.select().from(users).where(eq(users.id, input.userId)).limit(1);
    recipientEmail = assignedUser?.email ?? null;
  } else if (input.externalEmail) {
    recipientEmail = input.externalEmail;
  }

  if (!recipientEmail) return; // no email on record for this assignee — nothing to send

  const [program] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
  if (!program) return;

  const subject = `You've been assigned: ${stageTitle} — ${program.name}`;
  const body = `${buildGreeting(recipientEmail)}\n\n${actorName ?? "A colleague"} has assigned you to the following step for ${program.name}:\n\n"${stageTitle}"\n\nPlease log in to the review system for full details.\n\n— Automated notification, AKU Programme Review System`;

  await sendTrackedEmail({
    to: [recipientEmail],
    subject,
    body,
    reviewCycleId,
  });

  const [recipientAsSystemUser] = await db.select().from(users).where(eq(users.email, recipientEmail)).limit(1);
  if (recipientAsSystemUser) {
    await db.insert(notifications).values({
      userId: recipientAsSystemUser.id,
      title: `Assigned to you: ${stageTitle}`,
      body: `${actorName ?? "A colleague"} assigned you to "${stageTitle}" for ${program.name}.`,
      programId: program.id,
    });
  }
}

export async function setResponsiblePerson(
  reviewCycleId: string,
  programId: string,
  role: string,
  input: { userId?: string; externalName?: string; externalEmail?: string }
) {
  const { user } = await requireManageAccess(programId);

  if (!input.userId && !input.externalName) {
    throw new Error("Provide either an internal user or an external name.");
  }

  await db.insert(cycleRoleAssignments).values({
    reviewCycleId,
    role: role as any,
    userId: input.userId || null,
    externalName: input.externalName || null,
    externalEmail: input.externalEmail || null,
  });

  // Find the stage this role currently applies to, for the notification's title.
  const [relevantStage] = await db
    .select()
    .from(workflowStages)
    .where(and(eq(workflowStages.reviewCycleId, reviewCycleId), eq(workflowStages.ownerRole, role as any)))
    .limit(1);

  await notifyAssignment(reviewCycleId, programId, relevantStage?.title ?? "a review step", user.name, input);

  revalidatePath(`/programs/${programId}`);
}

/**
 * Uploads a document for a given workflow stage. Accepted formats: Word
 * (.doc/.docx) and PDF. Stored directly in Postgres as base64 — see the
 * schema comment on `artifacts.fileContentBase64` for why (Render's free
 * tier disk is ephemeral, so a database is the reliable free option here).
 * 10MB cap to keep database usage reasonable on Neon's free tier.
 */
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/pdf": "pdf",
};
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export async function uploadStageDocument(formData: FormData) {
  const reviewCycleId = formData.get("reviewCycleId") as string;
  const stageId = formData.get("stageId") as string;
  const programId = formData.get("programId") as string;
  const file = formData.get("file") as File | null;

  const { user } = await requireManageAccess(programId);

  if (!file || file.size === 0) {
    throw new Error("No file selected.");
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("File is too large (10MB limit).");
  }
  if (!ALLOWED_MIME_TYPES[file.type]) {
    throw new Error("Only Word (.doc/.docx) and PDF files are accepted.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  await db.insert(artifacts).values({
    reviewCycleId,
    workflowStageId: stageId,
    artifactType: "OTHER",
    fileName: file.name,
    fileMimeType: file.type,
    fileSizeBytes: file.size,
    fileContentBase64: base64,
    status: "submitted",
    submittedByUserId: user.id,
    submittedAt: new Date(),
  });

  revalidatePath(`/programs/${programId}`);
}

/**
 * Deletes an uploaded document. Available to anyone who can manage the
 * programme — not restricted to the original uploader, since a colleague
 * may need to remove a mistaken upload.
 */
export async function deleteStageDocument(artifactId: string, programId: string) {
  await requireManageAccess(programId);
  await db.delete(artifacts).where(eq(artifacts.id, artifactId));
  revalidatePath(`/programs/${programId}`);
}

/**
 * Adds an optional, informal note/reflection on a stage — visible to
 * anyone who can view the programme, not just the manage-capable roles,
 * since the point is cross-person handoff context (e.g. "here's what I'd
 * flag for whoever picks this up next").
 */
export async function addStageNote(stageId: string, programId: string, content: string) {
  const session = await auth();
  const user = session?.user as { id: string; role: string; region: string | null } | undefined;
  if (!user) throw new Error("Not authenticated.");
  if (!content.trim()) throw new Error("Note cannot be empty.");

  await db.insert(stageNotes).values({
    workflowStageId: stageId,
    authorUserId: user.id,
    content: content.trim(),
  });

  revalidatePath(`/programs/${programId}`);
}

export async function markNotificationRead(notificationId: string) {
  const session = await auth();
  const userId = session?.user?.id as string | undefined;
  if (!userId) throw new Error("Not authenticated.");

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));

  revalidatePath("/dashboard");
}
