export const performanceTypeDefs = `#graphql
  enum PerformanceGoalStatus { NOT_STARTED IN_PROGRESS COMPLETED CANCELLED }
  enum GoalPriority { LOW MEDIUM HIGH CRITICAL }
  enum FeedbackCategory { STRENGTH IMPROVEMENT COLLABORATION RECOGNITION }
  enum FeedbackVisibility { PRIVATE SHARED }
  enum GoalProgressType { PERCENTAGE NUMBER CURRENCY }
  enum GoalProgressDirection { INCREASE_FROM DECREASE_FROM }
  enum GoalDataSource { JIRA SALESFORCE GITHUB }
  enum GoalScope { INDIVIDUAL ORGANIZATION }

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
  }

  input GoalKeyResultUpdateInput {
    name: String
    completed: Boolean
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
    feedback(id: ID!): PerformanceFeedback!
    feedbackHistory(employeeId: ID): [PerformanceFeedback!]!
  }

  extend type Mutation {
    createGoal(input: PerformanceGoalInput!): PerformanceGoal!
    updateGoal(id: ID!, input: PerformanceGoalUpdateInput!): PerformanceGoal!
    deleteGoal(id: ID!): Boolean!
    updateGoalProgress(id: ID!, progress: Int!, comment: String): PerformanceGoal!
    updateGoalKeyResult(goalId: ID!, keyResultId: ID!, input: GoalKeyResultUpdateInput!): GoalKeyResult!
    deleteGoalKeyResult(goalId: ID!, keyResultId: ID!): Boolean!
    createFeedback(input: PerformanceFeedbackInput!): PerformanceFeedback!
  }
`;
