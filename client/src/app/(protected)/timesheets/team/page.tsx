import TeamTimesheetsClient from "@/components/timesheet/TeamTimesheetsClient";

export default async function TeamTimesheetsPage({
  searchParams,
}: {
  searchParams: Promise<{
    week?: string | string[];
    page?: string | string[];
    q?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const first = (value?: string | string[]) => Array.isArray(value) ? value[0] : value;
  const initialWeek = first(params.week);
  const initialPage = first(params.page);
  const initialSearch = first(params.q);

  return (
    <TeamTimesheetsClient
      key={`${initialWeek ?? ""}|${initialPage ?? ""}|${initialSearch ?? ""}`}
      initialWeek={initialWeek}
      initialPage={initialPage}
      initialSearch={initialSearch}
    />
  );
}
