import Link from "next/link";
import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { getVisiblePrograms } from "@/lib/db/queries";

export default async function ProgramsPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; q?: string; sort?: string }>;
}) {
  const session = await auth();
  const user = session!.user as { role: string; region: string | null };
  const { region: filterRegion, q, sort } = await searchParams;

  let visiblePrograms = await getVisiblePrograms(user.role, user.region);
  if (filterRegion) {
    visiblePrograms = visiblePrograms.filter((p) => p.region === filterRegion);
  }
  if (q) {
    const needle = q.toLowerCase();
    visiblePrograms = visiblePrograms.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.entityName.toLowerCase().includes(needle) ||
        (p.entityShortCode ?? "").toLowerCase().includes(needle)
    );
  }

  const sortMode = sort || "name";
  visiblePrograms = [...visiblePrograms].sort((a, b) => {
    if (sortMode === "year") return (b.yearOfCommencement ?? 0) - (a.yearOfCommencement ?? 0);
    if (sortMode === "year_asc") return (a.yearOfCommencement ?? 0) - (b.yearOfCommencement ?? 0);
    if (sortMode === "recent") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortMode === "region") return a.region.localeCompare(b.region) || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name); // default: name A-Z
  });

  return (
    <div className="flex-1 flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-paper-dim">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
          <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
            <div>
              <h1 className="font-display text-3xl text-navy-900 mb-1">Programmes</h1>
              <p className="text-ink-soft">
                All programmes visible to your account, per Policy 030 discipline groupings.
              </p>
            </div>
            <form method="get" className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Search by name or entity..."
                className="text-sm border border-line rounded-sm px-3 py-1.5 bg-white min-w-[220px]"
              />
              {user.role === "ADMIN" && (
                <select
                  name="region"
                  defaultValue={filterRegion ?? ""}
                  className="text-sm border border-line rounded-sm px-2 py-1.5 bg-white"
                >
                  <option value="">All regions</option>
                  <option value="PK">Pakistan</option>
                  <option value="EA">East Africa</option>
                  <option value="UK">United Kingdom</option>
                </select>
              )}
              <select
                name="sort"
                defaultValue={sortMode}
                className="text-sm border border-line rounded-sm px-2 py-1.5 bg-white"
              >
                <option value="name">Sort: Name (A–Z)</option>
                <option value="year">Sort: Year (newest first)</option>
                <option value="year_asc">Sort: Year (oldest first)</option>
                <option value="recent">Sort: Recently added</option>
                <option value="region">Sort: Region</option>
              </select>
              <button
                type="submit"
                className="text-sm bg-navy-800 hover:bg-navy-900 text-white px-3 py-1.5 rounded-sm"
              >
                Search
              </button>
              {(q || filterRegion) && (
                <Link href="/programs" className="text-sm text-ink-soft hover:underline">
                  Clear
                </Link>
              )}
            </form>
          </div>

          <p className="text-xs text-ink-soft mb-3">
            {visiblePrograms.length} programme{visiblePrograms.length === 1 ? "" : "s"}
          </p>

          <div className="bg-white rounded-sm border border-line shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-navy-900 text-navy-100 text-left">
                <tr>
                  <th className="px-6 py-3 font-medium">Programme</th>
                  <th className="px-6 py-3 font-medium">Entity</th>
                  <th className="px-6 py-3 font-medium">Region</th>
                  <th className="px-6 py-3 font-medium">Level</th>
                  <th className="px-6 py-3 font-medium">Commenced</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visiblePrograms.map((p) => (
                  <tr key={p.id} className="hover:bg-paper-dim transition-colors">
                    <td className="px-6 py-4">
                      <Link href={`/programs/${p.id}`} className="text-maroon-700 font-medium hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-ink-soft">{p.entityShortCode}</td>
                    <td className="px-6 py-4 text-ink-soft">{p.region}</td>
                    <td className="px-6 py-4 text-ink-soft capitalize">{p.level}</td>
                    <td className="px-6 py-4 text-ink-soft">{p.yearOfCommencement}</td>
                  </tr>
                ))}
                {visiblePrograms.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-ink-soft">
                      No programmes visible to your account.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
