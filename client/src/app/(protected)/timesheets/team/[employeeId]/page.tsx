import EmployeeTimesheetReview from "@/components/timesheet/EmployeeTimesheetReview";

export default async function EmployeeTimesheetReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{
    week?: string | string[];
    page?: string | string[];
    q?: string | string[];
    name?: string | string[];
    code?: string | string[];
  }>;
}) {
  const [{ employeeId }, search] = await Promise.all([params, searchParams]);
  const first = (value?: string | string[]) => Array.isArray(value) ? value[0] : value;
  const initialWeek = first(search.week);
  const initialPage = first(search.page);
  const initialSearch = first(search.q);
  const employeeName = first(search.name);
  const employeeCode = first(search.code);

  return (
    <EmployeeTimesheetReview
      key={`${employeeId}|${initialWeek ?? ""}|${initialPage ?? ""}|${initialSearch ?? ""}`}
      employeeId={employeeId}
      initialWeek={initialWeek}
      initialPage={initialPage}
      initialSearch={initialSearch}
      employeeName={employeeName}
      employeeCode={employeeCode}
    />
  );
}
