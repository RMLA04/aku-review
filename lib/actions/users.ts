"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { auth, signIn } from "@/lib/auth";
import { AuthError } from "next-auth";

/**
 * First-run setup only. Creates the very first administrator account, but
 * ONLY if the users table is completely empty — this is not a general
 * sign-up path. Once any account exists, this function refuses.
 */
export async function createFirstAdmin(formData: FormData) {
  const existingUsers = await db.select().from(users).limit(1);
  if (existingUsers.length > 0) {
    throw new Error("An account already exists — first-run setup is no longer available.");
  }

  const name = formData.get("name") as string;
  const email = (formData.get("email") as string).toLowerCase().trim();
  const password = formData.get("password") as string;

  const passwordHash = await bcrypt.hash(password, 10);

  await db.insert(users).values({
    name,
    email,
    passwordHash,
    persistentRole: "ADMIN",
    region: null,
  });

  try {
    await signIn("credentials", {
      email,
      password,
      loginMode: "admin",
      redirectTo: "/dashboard",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      redirect("/login");
    }
    throw err;
  }
}

export async function createUser(formData: FormData) {
  const session = await auth();
  const actor = session?.user as { role: string } | undefined;
  if (!actor || actor.role !== "ADMIN") {
    throw new Error("Only administrators can add users.");
  }

  const name = formData.get("name") as string;
  const email = (formData.get("email") as string).toLowerCase().trim();
  const persistentRole = formData.get("persistentRole") as any;
  const region = (formData.get("region") as string) || null;
  const password = formData.get("password") as string;

  const passwordHash = await bcrypt.hash(password, 10);

  await db.insert(users).values({
    name,
    email,
    passwordHash,
    persistentRole,
    region: region as any,
  });

  revalidatePath("/admin/users");
}
