import { useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type DashboardStats = {
  today: string;
  totalEmployees: number;
  activeEmployees: number;
  onNoticeEmployees: number;
  exitedEmployees: number;
  presentToday: number;
  onLeaveToday: number;
  pendingApprovals: number;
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
            today
            totalEmployees activeEmployees onNoticeEmployees exitedEmployees
            presentToday onLeaveToday pendingApprovals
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

export type DashboardEmployeeDetails = {
  id: string;
  email: string;
  phone: string | null;
  department: { name: string };
  designation: { title: string };
  location: { name: string };
  businessUnit: { name: string } | null;
};

export function useDashboardEmployeeDetails(employeeId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["dashboardEmployeeDetails", employeeId],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const data = await gqlRequest<{ employee: DashboardEmployeeDetails | null }>(
        `query ($id: ID!) {
          employee(id: $id) {
            id email phone
            department { name }
            designation { title }
            location { name }
            businessUnit { name }
          }
        }`,
        { id: employeeId },
      );
      return data.employee;
    },
  });
}