export const documentsTypeDefs = `#graphql
  enum StoredDocumentScope {
    COMPANY
    DEPARTMENT
    BUSINESS_UNIT
    EMPLOYEE
  }

  input StoredDocumentTargetInput {
    scope: StoredDocumentScope!
    employeeId: ID
    departmentId: ID
    businessUnitId: ID
  }

  type StoredDocument {
    id: ID!
    scope: StoredDocumentScope!
    fileName: String!
    contentType: String!
    fileSize: Int!
    createdAt: String!
  }

  type StoredDocumentUpload {
    uploadUrl: String!
    objectKey: String!
  }

  type StoredDocumentDownload {
    downloadUrl: String!
  }

  extend type Query {
    storedDocuments(target: StoredDocumentTargetInput!): [StoredDocument!]!
  }

  extend type Mutation {
    createStoredDocumentUploadUrl(
      target: StoredDocumentTargetInput!
      fileName: String!
      contentType: String!
      fileSize: Int!
    ): StoredDocumentUpload!
    registerStoredDocument(
      target: StoredDocumentTargetInput!
      objectKey: String!
      fileName: String!
      contentType: String!
      fileSize: Int!
    ): StoredDocument!
    getStoredDocumentDownloadUrl(fileId: ID!): StoredDocumentDownload!
    removeStoredDocument(fileId: ID!): Boolean!
  }
`;
