export const performanceTypeDefs = `#graphql
  enum PerformanceGoalStatus { NOT_STARTED IN_PROGRESS COMPLETED CANCELLED }
  enum GoalPriority { LOW MEDIUM HIGH CRITICAL }
  enum FeedbackCategory { STRENGTH IMPROVEMENT COLLABORATION RECOGNITION }
  enum FeedbackVisibility { PRIVATE SHARED }
  enum GoalProgressType { PERCENTAGE NUMBER CURRENCY }
  enum GoalProgressDirection { INCREASE_FROM DECREASE_FROM }
  enum GoalDataSource { JIRA SALESFORCE GITHUB }
  enum GoalScope { INDIVIDUAL ORGANIZATION }
  enum GoalApprovalStatus { NOT_REQUIRED PENDING APPROVED REJECTED }
  enum GoalApprovalDecision { APPROVE REJECT }
  enum GoalChangeType { EDIT_GOAL DELETE_GOAL EDIT_KEY_RESULT DELETE_KEY_RESULT }
  enum GoalChangeDecision { APPROVE REJECT }

  type PerformanceEmployee {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
    departmentId: ID!
    managerId: ID
  }

  type GoalHistory {
    id: ID!
    progress: Int!
    status: PerformanceGoalStatus!
    comment: String
    createdAt: String!
    actor: PerformanceEmployee
  }

  type PerformanceGoal {
    id: ID!
    employee: PerformanceEmployee
    title: String!
    description: String
    target: String!
    scope: GoalScope!
    priority: GoalPriority!
    startsAt: String!
    dueAt: String!
    status: PerformanceGoalStatus!
    progress: Int!
    approvalStatus: GoalApprovalStatus!
    changeRequestPending: Boolean!
    deletionRequested: Boolean!
    successMetric: SuccessMetric
    keyResults: [GoalKeyResult!]!
    history: [GoalHistory!]!
    createdAt: String!
    updatedAt: String!
  }

  type SuccessMetric {
    progressType: GoalProgressType!
    startValue: Float!
    endValue: Float!
    direction: GoalProgressDirection!
    metricName: String
    autoUpdate: Boolean!
    dataSource: GoalDataSource
  }

  type GoalKeyResult {
    id: ID!
    name: String!
    position: Int!
    completed: Boolean!
    details: GoalKeyResultDetails!
  }

  type GoalKeyResultDetails {
    progress: Int!
    deletionRequested: Boolean!
    description: String
    scope: GoalScope!
    priority: GoalPriority!
    startsAt: String!
    dueAt: String!
    successMetric: SuccessMetric
    employee: PerformanceEmployee
  }

  type GoalChangeRequest {
    id: ID!
    type: GoalChangeType!
    goal: PerformanceGoal!
    keyResultId: ID
    keyResultName: String
    requester: PerformanceEmployee
    createdAt: String!
    requestedChanges: String
  }

  input GoalKeyResultUpdateInput {
    name: String
    completed: Boolean
    progress: Int
    comment: String
    description: String
    scope: GoalScope
    priority: GoalPriority
    startsAt: String
    dueAt: String
    successMetric: SuccessMetricInput
  }

  input GoalKeyResultCreateInput {
    name: String!
    description: String
    scope: GoalScope!
    priority: GoalPriority!
    startsAt: String!
    dueAt: String!
    successMetric: SuccessMetricInput!
  }

  type PerformanceFeedback {
    id: ID!
    sender: PerformanceEmployee!
    recipient: PerformanceEmployee!
    category: FeedbackCategory!
    visibility: FeedbackVisibility!
    message: String!
    createdAt: String!
  }

  input PerformanceGoalInput {
    employeeId: ID
    title: String!
    description: String
    target: String!
    priority: GoalPriority!
    startsAt: String!
    dueAt: String!
    scope: GoalScope
    successMetric: SuccessMetricInput
    keyResults: [String!]
  }
  input SuccessMetricInput {
    progressType: GoalProgressType!
    startValue: Float!
    endValue: Float!
    direction: GoalProgressDirection!
    metricName: String
    autoUpdate: Boolean!
    dataSource: GoalDataSource
  }
  input PerformanceGoalUpdateInput {
    title: String
    description: String
    target: String
    priority: GoalPriority
    startsAt: String
    dueAt: String
    status: PerformanceGoalStatus
    successMetric: SuccessMetricInput
    keyResults: [String!]
  }
  input PerformanceFeedbackInput {
    recipientId: ID!
    category: FeedbackCategory!
    visibility: FeedbackVisibility
    message: String!
  }

  extend type Query {
    myGoals: [PerformanceGoal!]!
    goals(employeeId: ID): [PerformanceGoal!]!
    goal(id: ID!): PerformanceGoal!
    pendingGoalApprovals: [PerformanceGoal!]!
    pendingGoalChangeRequests: [GoalChangeRequest!]!
    feedback(id: ID!): PerformanceFeedback!
    feedbackHistory(employeeId: ID): [PerformanceFeedback!]!
  }

  extend type Mutation {
    createGoal(input: PerformanceGoalInput!): PerformanceGoal!
    updateGoal(id: ID!, input: PerformanceGoalUpdateInput!): PerformanceGoal!
    deleteGoal(id: ID!): Boolean!
    updateGoalProgress(id: ID!, progress: Int!, comment: String): PerformanceGoal!
    reviewGoal(id: ID!, decision: GoalApprovalDecision!, note: String): PerformanceGoal!
    reviewGoalChangeRequest(id: ID!, decision: GoalChangeDecision!, note: String): Boolean!
    addGoalKeyResult(goalId: ID!, input: GoalKeyResultCreateInput!): Boolean!
    updateGoalKeyResult(goalId: ID!, keyResultId: ID!, input: GoalKeyResultUpdateInput!): GoalKeyResult!
    deleteGoalKeyResult(goalId: ID!, keyResultId: ID!): Boolean!
    createFeedback(input: PerformanceFeedbackInput!): PerformanceFeedback!
  }
`;
