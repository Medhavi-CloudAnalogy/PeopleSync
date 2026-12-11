import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { graphql } from "@/gql";
import type { MyPerformanceGoalsQuery, PerformanceGoalInput, TypedDocumentString } from "@/gql/graphql";
import { gqlRequest } from "@/lib/graphql-client";

const MY_GOALS = graphql(`
  query MyPerformanceGoals {
    myGoals {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee { id employeeCode firstName lastName }
      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
      keyResults {
        id name position completed
        details {
          progress deletionRequested description scope priority startsAt dueAt
          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
          employee { id employeeCode firstName lastName }
        }
      }
      history { id progress status comment createdAt actor { id firstName lastName } }
    }
  }
`);

const GOALS = graphql(`
  query PerformanceGoals($employeeId: ID) {
    goals(employeeId: $employeeId) {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee { id employeeCode firstName lastName }
      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
      keyResults {
        id name position completed
        details {
          progress deletionRequested description scope priority startsAt dueAt
          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
          employee { id employeeCode firstName lastName }
        }
      }
      history { id progress status comment createdAt actor { id firstName lastName } }
    }
  }
`);

const GOAL = graphql(`
  query PerformanceGoal($id: ID!) {
    goal(id: $id) {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee { id employeeCode firstName lastName }
      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
      keyResults {
        id name position completed
        details {
          progress deletionRequested description scope priority startsAt dueAt
          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
          employee { id employeeCode firstName lastName }
        }
      }
      history { id progress status comment createdAt actor { id firstName lastName } }
    }
  }
`);

const PENDING_GOAL_APPROVALS = graphql(`
  query PendingPerformanceGoalApprovals {
    pendingGoalApprovals {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee { id employeeCode firstName lastName }
      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
      keyResults {
        id name position completed
        details {
          progress deletionRequested description scope priority startsAt dueAt
          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
          employee { id employeeCode firstName lastName }
        }
      }
      history { id progress status comment createdAt actor { id firstName lastName } }
    }
  }
`);

const PENDING_GOAL_CHANGE_REQUESTS = graphql(`
  query PendingGoalChangeRequests {
    pendingGoalChangeRequests {
      id
      type
      keyResultId
      keyResultName
      requester { id employeeCode firstName lastName }
      createdAt
      requestedChanges
      goal {
        id title description target priority startsAt dueAt status progress approvalStatus changeRequestPending deletionRequested scope
        employee { id employeeCode firstName lastName }
        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
        keyResults {
          id name position completed
          details {
            progress deletionRequested description scope priority startsAt dueAt
            successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
            employee { id employeeCode firstName lastName }
          }
        }
        history { id progress status comment createdAt actor { id firstName lastName } }
      }
    }
  }
`);

const FEEDBACK = graphql(`
  query PerformanceFeedback($id: ID!) {
    feedback(id: $id) {
      id
      category
      visibility
      message
      createdAt
      sender { id firstName lastName }
      recipient { id firstName lastName }
    }
  }
`);

const FEEDBACK_HISTORY = graphql(`
  query PerformanceFeedbackHistory($employeeId: ID) {
    feedbackHistory(employeeId: $employeeId) {
      id
      category
      visibility
      message
      createdAt
      sender { id firstName lastName }
      recipient { id firstName lastName }
    }
  }
`);

const CREATE_GOAL = graphql(`
  mutation CreatePerformanceGoal($input: PerformanceGoalInput!) {
    createGoal(input: $input) {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee { id employeeCode firstName lastName }
      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
      keyResults {
        id name position completed
        details {
          progress deletionRequested description scope priority startsAt dueAt
          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
          employee { id employeeCode firstName lastName }
        }
      }
      history { id progress status comment createdAt actor { id firstName lastName } }
    }
  }
`);

const UPDATE_GOAL_KEY_RESULT = graphql(`
  mutation UpdatePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!, $input: GoalKeyResultUpdateInput!) {
    updateGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId, input: $input) {
      id
      name
      position
      completed
      details {
        progress deletionRequested description scope priority startsAt dueAt
        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }
        employee { id employeeCode firstName lastName }
      }
    }
  }
`);

const ADD_GOAL_KEY_RESULT = graphql(`
  mutation AddPerformanceGoalKeyResult($goalId: ID!, $input: GoalKeyResultCreateInput!) {
    addGoalKeyResult(goalId: $goalId, input: $input)
  }
`);

const DELETE_GOAL_KEY_RESULT = graphql(`
  mutation DeletePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!) {
    deleteGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId)
  }
`);

const UPDATE_GOAL = graphql(`
  mutation UpdatePerformanceGoal($id: ID!, $input: PerformanceGoalUpdateInput!) {
    updateGoal(id: $id, input: $input) { id }
  }
`);

const DELETE_GOAL = graphql(`
  mutation DeletePerformanceGoal($id: ID!) {
    deleteGoal(id: $id)
  }
`);

const UPDATE_GOAL_PROGRESS = graphql(`
  mutation UpdatePerformanceGoalProgress($id: ID!, $progress: Int!, $comment: String) {
    updateGoalProgress(id: $id, progress: $progress, comment: $comment) { id progress }
  }
`);

const REVIEW_GOAL = graphql(`
  mutation ReviewPerformanceGoal($id: ID!, $decision: GoalApprovalDecision!, $note: String) {
    reviewGoal(id: $id, decision: $decision, note: $note) { id progress status approvalStatus }
  }
`);

const REVIEW_GOAL_CHANGE_REQUEST = graphql(`
  mutation ReviewGoalChangeRequest($id: ID!, $decision: GoalChangeDecision!, $note: String) {
    reviewGoalChangeRequest(id: $id, decision: $decision, note: $note)
  }
`);

const CREATE_FEEDBACK = graphql(`
  mutation CreatePerformanceFeedback($input: PerformanceFeedbackInput!) {
    createFeedback(input: $input) { id }
  }
`);

type TypedDocument<TData, TVariables> = TypedDocumentString<TData, TVariables>;

function usePerformanceMutation<TData, TVariables>(document: TypedDocument<TData, TVariables>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: TVariables) => gqlRequest(document, variables),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["performance"] }),
  });
}

export const useMyGoals = () =>
  useQuery({
    queryKey: ["performance", "myGoals"],
    queryFn: () => gqlRequest(MY_GOALS),
    select: (data) => data.myGoals,
  });

export const useGoals = (employeeId?: string, enabled = true, preservePreviousData = true) =>
  useQuery({
    queryKey: ["performance", "goals", employeeId],
    enabled,
    ...(preservePreviousData ? { placeholderData: keepPreviousData } : {}),
    queryFn: () => gqlRequest(GOALS, { employeeId }),
    select: (data) => data.goals,
  });

export const usePendingGoalApprovals = (enabled = true) =>
  useQuery({
    queryKey: ["performance", "pendingGoalApprovals"],
    enabled,
    queryFn: () => gqlRequest(PENDING_GOAL_APPROVALS),
    select: (data) => data.pendingGoalApprovals,
  });

export const usePendingGoalChangeRequests = (enabled = true) =>
  useQuery({
    queryKey: ["performance", "pendingGoalChangeRequests"],
    enabled,
    queryFn: () => gqlRequest(PENDING_GOAL_CHANGE_REQUESTS),
    select: (data) => data.pendingGoalChangeRequests,
  });

export const useGoal = (id?: string) =>
  useQuery({
    queryKey: ["performance", "goal", id],
    enabled: !!id,
    queryFn: () => {
      if (!id) throw new Error("A goal ID is required.");
      return gqlRequest(GOAL, { id });
    },
    select: (data) => data.goal,
  });

export const usePerformanceFeedback = (id?: string) =>
  useQuery({
    queryKey: ["performance", "feedback", id],
    enabled: !!id,
    queryFn: () => {
      if (!id) throw new Error("A feedback ID is required.");
      return gqlRequest(FEEDBACK, { id });
    },
    select: (data) => data.feedback,
  });

export const usePerformanceFeedbackHistory = (employeeId?: string) =>
  useQuery({
    queryKey: ["performance", "feedbackHistory", employeeId ?? "me"],
    placeholderData: keepPreviousData,
    queryFn: () => gqlRequest(FEEDBACK_HISTORY, { employeeId }),
    select: (data) => data.feedbackHistory,
  });

export const useCreateGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { input: PerformanceGoalInput }) =>
      gqlRequest(CREATE_GOAL, variables),
    onSuccess: async ({ createGoal }) => {
      queryClient.setQueryData<MyPerformanceGoalsQuery>(["performance", "myGoals"], (current) =>
        current
          ? { myGoals: [createGoal, ...current.myGoals.filter((goal) => goal.id !== createGoal.id)] }
          : current
      );
      await queryClient.invalidateQueries({ queryKey: ["performance"] });
    },
  });
};
export const useUpdateGoal = () => usePerformanceMutation(UPDATE_GOAL);
export const useAddGoalKeyResult = () => usePerformanceMutation(ADD_GOAL_KEY_RESULT);
export const useUpdateGoalKeyResult = () => usePerformanceMutation(UPDATE_GOAL_KEY_RESULT);
export const useDeleteGoalKeyResult = () => usePerformanceMutation(DELETE_GOAL_KEY_RESULT);
export const useDeleteGoal = () => usePerformanceMutation(DELETE_GOAL);
export const useUpdateGoalProgress = () => usePerformanceMutation(UPDATE_GOAL_PROGRESS);
export const useReviewGoalApproval = () => usePerformanceMutation(REVIEW_GOAL);
export const useReviewGoalChangeRequest = () => usePerformanceMutation(REVIEW_GOAL_CHANGE_REQUEST);
export const useCreatePerformanceFeedback = () => usePerformanceMutation(CREATE_FEEDBACK);
