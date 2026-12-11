export const notificationTypeDefs = `#graphql
  enum NotificationType {
    LEAVE_REQUESTED LEAVE_APPROVED LEAVE_REJECTED LEAVE_CANCELLED
    REGULARIZATION_REQUESTED REGULARIZATION_APPROVED REGULARIZATION_REJECTED REGULARIZATION_CANCELLED
    TIMESHEET_SUBMITTED TIMESHEET_APPROVED TIMESHEET_REJECTED
    PROJECT_ASSIGNED PROJECT_ROLE_CHANGED PROJECT_REMOVED TICKET_RAISED
    OBJECTIVE_APPROVAL_REQUESTED OBJECTIVE_CHANGE_REQUESTED OBJECTIVE_ASSIGNED OBJECTIVE_REVIEWED
  }

  type Notification {
    id: ID!
    type: NotificationType!
    title: String!
    body: String!
    entity: String!
    entityId: String!
    link: String!
    readAt: String
    createdAt: String!
  }

  type NotificationPage {
    items: [Notification!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  extend type Query {
    notifications(page: Int, pageSize: Int, unreadOnly: Boolean): NotificationPage!
    unreadNotificationCount: Int!
  }

  extend type Mutation {
    markNotificationRead(id: ID!): Notification!
    markAllNotificationsRead: Int!
  }
`;
