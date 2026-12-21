import { useQuery } from "@tanstack/react-query";
import { graphql } from "@/gql";
import type { MyTeamSummaryQuery } from "@/gql/graphql";
import { gqlRequest } from "@/lib/graphql-client";

const MY_TEAM_SUMMARY = graphql(`
  query MyTeamSummary($month: String!) {
    myTeamSummary(month: $month) {
      viewerId
      today
      month
      teamName
      departmentName
      members {
        id
        employeeCode
        firstName
        lastName
        fullName
        workEmail
        phone
        designation
        department
        team
        businessUnit
        costCentre
        location
        employmentType
        status
        joinedAt
        reportsCount
        manager { id employeeCode firstName lastName fullName designation }
        secondaryManager { id employeeCode firstName lastName fullName designation }
      }
      attendance {
        employeeId
        date
        status
        onTime
        remoteClockIn
        clockedIn
      }
      approvedLeaves {
        employeeId
        fromDate
        toDate
        leaveType
        isPaid
      }
      holidays {
        employeeId
        date
        name
      }
    }
  }
`);

export type MyTeamSummary = MyTeamSummaryQuery["myTeamSummary"];

export function useMyTeamSummary(month: string) {
  return useQuery({
    queryKey: ["my-team-summary", month],
    queryFn: () => gqlRequest(MY_TEAM_SUMMARY, { month }),
    select: (data) => data.myTeamSummary,
  });
}
