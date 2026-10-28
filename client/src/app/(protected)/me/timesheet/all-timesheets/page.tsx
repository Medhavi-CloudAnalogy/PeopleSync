import { AllTimesheetsPage } from "@/components/timesheet/AllTimesheetsPage";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  const { week } = await searchParams;
  return <AllTimesheetsPage initialWeek={Array.isArray(week) ? week[0] : week} />;
}
