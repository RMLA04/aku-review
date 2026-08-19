import "../lib/load-env";
import bcrypt from "bcryptjs";
import { db } from "../lib/db";
import { eq, gt, and, notInArray, sql } from "drizzle-orm";
import {
  users,
  reviewCycles,
  workflowStages,
  emailTemplates,
  reminderRules,
} from "../lib/db/schema";
import {
  WORKFLOW_STAGE_TEMPLATE,
  EMAIL_TEMPLATES,
  GENERIC_REMINDER_OFFSET_DAYS,
} from "../lib/db/seed-data";
import { seedFromMasterDataset } from "./seed-master-dataset";

async function main() {
  console.log("Seeding database...");

  // ---- Users -------------------------------------------------------------
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const seedUsers = [
    // Faisal Nota is now the primary admin account (was previously two
    // separate entries: a placeholder "QTL Director"/admin@aku.edu and a
    // QAI_NET_DIRECTOR record for Faisal — merged into one real ADMIN
    // account per explicit instruction (2026-08-18).
    { name: "Faisal Nota", email: "faisal.notta@aku.edu", persistentRole: "ADMIN" as const, region: null },
    { name: "Adolat", email: "adolatrahimsho@gmail.com", persistentRole: "ADMIN" as const, region: null },
    { name: "Farah Naz", email: "farah.naz@aku.edu", persistentRole: "QAA_REGIONAL" as const, region: "PK" as const },
    { name: "Angelus", email: "angelus@aku.edu", persistentRole: "QAA_REGIONAL" as const, region: "EA" as const },
    // Lojvar Tufalonova: assigned UK region (2026-08-18 admin decision) —
    // ISMC/UK programmes had no regional coordinator before this.
    { name: "Lojvar Tufalonova", email: "lojvar.tufalonova2@aku.edu", persistentRole: "QAA_REGIONAL" as const, region: "UK" as const },
    // Real people from QAI_list_of_programme_name_directors (2026-08-18):
    { name: "Tania Bubela", email: "tania.bubela@aku.edu", persistentRole: "PROVOST" as const, region: null },
    { name: "Naveed Yousuf", email: "naveed.yousuf@aku.edu", persistentRole: "QARC_CHAIR" as const, region: null },
    { name: "Jane Rarieya", email: "viceprovost.qtl@aku.edu", persistentRole: "VP_QTL" as const, region: null },
  ];

  const insertedUsers = await db
    .insert(users)
    .values(seedUsers.map((u) => ({ ...u, passwordHash })))
    .onConflictDoNothing({ target: users.email })
    .returning();

  console.log(`Users seeded (or already present). Default password: ${defaultPassword}`);

  // ---- Admin merge migration (2026-08-18): the old placeholder
  // "QTL Director"/admin@aku.edu account is merged into Faisal Nota's real
  // identity. Handles a database that was already seeded before this
  // change — a fresh database never has the old row, so this is a no-op
  // there. ---------------------------------------------------------------
  const [oldPlaceholderAdmin] = await db.select().from(users).where(eq(users.email, "admin@aku.edu")).limit(1);
  if (oldPlaceholderAdmin) {
    await db.delete(users).where(eq(users.email, "admin@aku.edu"));
    console.log("  Removed old placeholder admin account (admin@aku.edu).");
  }
  await db
    .update(users)
    .set({ name: "Faisal Nota", persistentRole: "ADMIN" })
    .where(eq(users.email, "faisal.notta@aku.edu"));
  console.log("  Confirmed faisal.notta@aku.edu is the primary administrator account.");

  // ---- Email templates -----------------------------------------------------
  await db
    .insert(emailTemplates)
    .values(
      EMAIL_TEMPLATES.map((t) => ({
        templateCode: t.templateCode,
        name: t.name,
        triggerStageCode: t.triggerStageCode,
        subjectPattern: t.subjectPattern,
        bodyPattern: t.bodyPattern,
        senderRole: t.senderRole,
        recipientRole: t.recipientRole,
        ccRoles: t.ccRoles,
        requiredAttachments: t.requiredAttachments,
      }))
    )
    .onConflictDoUpdate({
      target: emailTemplates.templateCode,
      // Templates always sync to seed-data.ts on re-run — this is the
      // actual source of truth for template wording right now. If/when
      // admin-editable templates matter more than syncing from source,
      // this should change to onConflictDoNothing plus a separate
      // explicit "reset to default" action instead.
      set: {
        name: sql`excluded.name`,
        triggerStageCode: sql`excluded.trigger_stage_code`,
        subjectPattern: sql`excluded.subject_pattern`,
        bodyPattern: sql`excluded.body_pattern`,
        senderRole: sql`excluded.sender_role`,
        recipientRole: sql`excluded.recipient_role`,
        ccRoles: sql`excluded.cc_roles`,
        requiredAttachments: sql`excluded.required_attachments`,
        updatedAt: sql`now()`,
      },
    });

  console.log(`Email templates seeded/synced (${EMAIL_TEMPLATES.length}).`);

  // ---- Reminder rules: generic 10/7/3/1-day-before, per stage that has an
  // associated email template. See seed-data.ts for why these numbers are
  // a stand-in, not sourced from official policy wording. -----------------
  let reminderRulesCreated = 0;
  for (const stage of WORKFLOW_STAGE_TEMPLATE) {
    if (!stage.emailTemplateCode) continue;

    const [existing] = await db
      .select()
      .from(reminderRules)
      .where(eq(reminderRules.stageCode, stage.stageCode))
      .limit(1);

    // If ANY rule already exists for this stage, assume this stage's
    // rules were already seeded (or intentionally customized) and don't
    // touch it again.
    if (existing) continue;

    for (const offsetDays of GENERIC_REMINDER_OFFSET_DAYS) {
      await db.insert(reminderRules).values({
        stageCode: stage.stageCode,
        timing: "before",
        offsetDays,
        templateCode: stage.emailTemplateCode,
        label: `${offsetDays}-day reminder — ${stage.title}`,
        sourceNote:
          "Generic interval per admin decision (2026-08-13) — not sourced from official AKU policy wording. Replace with a stage-specific interval once confirmed.",
      });
      reminderRulesCreated++;
    }
  }
  console.log(`Reminder rules seeded: ${reminderRulesCreated} (or already present).`);

  // ---- Clean up reminder rules left over from the old (pre 2026-08-13)
  // workflow stage codes — harmless if left, but tidied up for clarity. ----
  const currentStageCodes = WORKFLOW_STAGE_TEMPLATE.map((s) => s.stageCode);
  const staleDeleted = await db
    .delete(reminderRules)
    .where(notInArray(reminderRules.stageCode, currentStageCodes))
    .returning();
  if (staleDeleted.length > 0) {
    console.log(`Removed ${staleDeleted.length} reminder rule(s) referencing obsolete stage codes.`);
  }

  // ---- Migrate existing review cycles to the updated (2026-08-13) 21-step
  // workflow. Steps 1-3 are left completely untouched. Steps 4+ are only
  // regenerated for cycles that have NOT progressed past step 3 — if a
  // cycle has already moved further, it is left alone and flagged for
  // manual review, so real progress is never silently destroyed. ---------
  const allCycles = await db.select().from(reviewCycles);
  for (const cycle of allCycles) {
    const existingStages = await db
      .select()
      .from(workflowStages)
      .where(eq(workflowStages.reviewCycleId, cycle.id));

    const alreadyMigrated =
      existingStages.length === WORKFLOW_STAGE_TEMPLATE.length &&
      existingStages.some((s) => s.stageCode === "REPORT_REMINDER_1_SUPPORT");
    if (alreadyMigrated) continue;

    const stagesBeyondStep3 = existingStages.filter(
      (s) => s.sequenceNumber > 3 && s.status !== "pending"
    );
    if (stagesBeyondStep3.length > 0) {
      console.warn(
        `  SKIPPED migration for cycle ${cycle.id}: progress exists beyond step 3. Migrate manually.`
      );
      continue;
    }

    await db
      .delete(workflowStages)
      .where(and(eq(workflowStages.reviewCycleId, cycle.id), gt(workflowStages.sequenceNumber, 3)));

    const newStages = WORKFLOW_STAGE_TEMPLATE.filter((s) => s.sequenceNumber > 3);
    await db.insert(workflowStages).values(
      newStages.map((s) => ({
        reviewCycleId: cycle.id,
        sequenceNumber: s.sequenceNumber,
        stageCode: s.stageCode,
        title: s.title,
        ownerRole: s.ownerRole,
        status: "pending" as const,
      }))
    );
    console.log(`  Migrated cycle ${cycle.id} to the updated workflow (steps 4-21 regenerated).`);
  }

  // ---- Programs, review cycles, and stages: real individual programmes -
  // Per explicit instruction (2026-08-18), the entire programme list is
  // now sourced from QAI_Master_Dataset.xlsx (real individual programmes,
  // not the earlier 10 discipline-grouping placeholders). This wipes and
  // re-derives ALL programme data every run — see seed-master-dataset.ts
  // for the full transformation and its documented approximations.
  await seedFromMasterDataset();

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
