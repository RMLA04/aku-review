import Link from "next/link";
import { auth, signOut } from "@/lib/auth";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  QAA_REGIONAL: "Quality Assurance Associate",
  QAI_NET_DIRECTOR: "QAI_net Director",
  VP_QTL: "Vice Provost, QTL",
  ASSOC_VP_QTL: "Associate Vice Provost, QTL",
  QARC_CHAIR: "QARC Chair",
  QARC_MEMBER: "QARC Member",
  PROVOST: "Provost",
  ENTITY_USER: "Entity User",
};

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user as
    | { name?: string | null; role?: string; region?: string | null }
    | undefined;

  return (
    <header className="sticky top-0 z-30 bg-navy-900 border-b-4 border-maroon-700 shadow-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between h-16">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gold-500 text-navy-900 font-display font-semibold flex items-center justify-center text-sm">
            AKU
          </div>
          <div className="leading-tight">
            <Link href="/dashboard" className="font-display text-white text-base tracking-tight">
              Programme Review System
            </Link>
            <p className="text-navy-100/60 text-[11px]">Academic Quality Framework — Policy 030</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm text-navy-100">
          <Link href="/dashboard" className="hover:text-gold-500 transition-colors">
            Dashboard
          </Link>
          <Link href="/programs" className="hover:text-gold-500 transition-colors">
            Programmes
          </Link>
          <Link href="/milestones" className="hover:text-gold-500 transition-colors">
            Milestones
          </Link>
          {user?.role === "ADMIN" && (
            <Link href="/admin/users" className="hover:text-gold-500 transition-colors">
              Users
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-4">
          {user && (
            <div className="text-right hidden sm:block">
              <p className="text-sm text-white leading-none">{user.name}</p>
              <p className="text-[11px] text-navy-100/60 mt-0.5">
                {ROLE_LABELS[user.role ?? ""] ?? user.role}
                {user.region ? ` · ${user.region}` : ""}
              </p>
            </div>
          )}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="text-xs rounded-sm border border-navy-100/30 text-navy-100 px-3 py-1.5 hover:bg-navy-800 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
