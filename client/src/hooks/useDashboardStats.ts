import { useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type DashboardStats = {
  totalEmployees: number;
  activeEmployees: number;
  onNoticeEmployees: number;
  exitedEmployees: number;
  newJoiners: { id: string; employeeCode: string; name: string; department: string; joinedAt: string }[];
  upcomingBirthdays: { id: string; name: string; month: number; day: number }[];
  upcomingAnniversaries: { id: string; name: string; years: number; month: number; day: number }[];
};

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      const data = await gqlRequest<{ dashboardStats: DashboardStats }>(
        `query {
          dashboardStats {
            totalEmployees activeEmployees onNoticeEmployees exitedEmployees
            newJoiners { id employeeCode name department joinedAt }
            upcomingBirthdays { id name month day }
            upcomingAnniversaries { id name years month day }
          }
        }`
      );
      return data.dashboardStats;
    },
  });
}