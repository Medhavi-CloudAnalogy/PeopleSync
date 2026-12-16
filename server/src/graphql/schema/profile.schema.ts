export const profileTypeDefs = `#graphql
  enum IdentityDocumentType {
    PAN
    AADHAAR
  }

  enum IdentitySlot {
    PAN
    PHOTO_ID
    ADDRESS_PROOF
  }

  enum PaymentMode {
    BANK_TRANSFER
    CHEQUE
    CASH
  }

  enum PayCycle {
    MONTHLY
    BIWEEKLY
    WEEKLY
  }

  enum TaxRegime {
    NEW
    OLD
  }

  type IdentityDocumentFile {
    id: ID!
    fileName: String!
    contentType: String!
    fileSize: Int!
    createdAt: String!
  }

  type IdentityDocument {
    id: ID!
    slot: IdentitySlot!
    type: IdentityDocumentType!
    number: String
    numberLast4: String!
    nameOnDocument: String!
    dateOfBirth: String
    parentName: String
    address: String
    gender: Gender
    enrollmentNumber: String
    files: [IdentityDocumentFile!]!
    verified: Boolean!
    verifiedAt: String
  }

  type IdentityDocumentUpload {
    uploadUrl: String!
    objectKey: String!
  }

  type IdentityDocumentDownload {
    downloadUrl: String!
  }

  type PayrollProfile {
    id: ID!
    paymentMode: PaymentMode!
    bankBranch: String
    payCycle: PayCycle!
    taxRegime: TaxRegime!
    pfEnabled: Boolean!
    pfNumber: String
    uan: String
    pfJoinedAt: String
    pfAccountName: String
    esiEligible: Boolean!
    esiNumber: String
    lwfEnabled: Boolean!
  }

  input IdentityDocumentInput {
    slot: IdentitySlot!
    type: IdentityDocumentType!
    number: String
    nameOnDocument: String!
    dateOfBirth: String
    parentName: String
    address: String
    gender: Gender
    enrollmentNumber: String
  }

  input PayrollProfileInput {
    paymentMode: PaymentMode
    bankBranch: String
    payCycle: PayCycle
    taxRegime: TaxRegime
    pfEnabled: Boolean
    pfNumber: String
    uan: String
    pfJoinedAt: String
    pfAccountName: String
    esiEligible: Boolean
    esiNumber: String
    lwfEnabled: Boolean
  }

  type EmployeeEducation {
    branch: String
    completedAt: String
    degree: String
    grade: String
    institution: String
    location: String
    qualification: String!
    startedAt: String
  }

  input EmployeeEducationInput {
    branch: String
    completedAt: String
    degree: String
    grade: String
    institution: String
    location: String
    qualification: String!
    startedAt: String
  }

  type EmployeeFamilyMember {
    contactNumber: String
    dateOfBirth: String
    name: String!
    relation: String!
  }

  input EmployeeFamilyMemberInput {
    contactNumber: String
    dateOfBirth: String
    name: String!
    relation: String!
  }

  type EmployeeExperience {
    companyName: String!
    endDate: String
    jobTitle: String
    startDate: String
    totalTenure: String
  }

  input EmployeeExperienceInput {
    companyName: String!
    endDate: String
    jobTitle: String
    startDate: String
    totalTenure: String
  }

  type EmployeeJobProfileDetails {
    airTicketPolicy: String
    attendanceNumber: String
    attendancePenalizationPolicy: String
    attendanceTimeTrackingPolicy: String
    band: String
    contractStatus: String
    expensePolicy: String
    grade: String
    hiringType: String
    holidayCalendar: String
    joiningEntity: String
    leavePlan: String
    loanPolicy: String
    noticePeriod: String
    overtime: String
    payBand: String
    payGrade: String
    payrollTimeSource: String
    secondaryJobTitle: String
    shift: String
    shiftAllowancePolicy: String
    shiftWeeklyOffRule: String
    timeType: String
    timesheetPolicy: String
    weeklyOffPolicy: String
    workerType: String
  }

  input EmployeeJobProfileDetailsInput {
    airTicketPolicy: String
    attendanceNumber: String
    attendancePenalizationPolicy: String
    attendanceTimeTrackingPolicy: String
    band: String
    contractStatus: String
    expensePolicy: String
    grade: String
    hiringType: String
    holidayCalendar: String
    joiningEntity: String
    leavePlan: String
    loanPolicy: String
    noticePeriod: String
    overtime: String
    payBand: String
    payGrade: String
    payrollTimeSource: String
    secondaryJobTitle: String
    shift: String
    shiftAllowancePolicy: String
    shiftWeeklyOffRule: String
    timeType: String
    timesheetPolicy: String
    weeklyOffPolicy: String
    workerType: String
  }

  type EmployeeProfileDetails {
    bloodGroup: String
    currentAddress: String
    displayName: String
    education: [EmployeeEducation!]!
    familyMembers: [EmployeeFamilyMember!]!
    jobDetails: EmployeeJobProfileDetails!
    maritalStatus: String
    middleName: String
    nationality: String
    physicallyHandicapped: Boolean
    previousExperience: [EmployeeExperience!]!
    professionalSummary: String
    totalWorkExperienceBeforeJoining: String
    residenceNumber: String
    skills: [String!]!
    workNumber: String
    permanentAddress: String
    whatILoveAboutJob: String
    interestsAndHobbies: String
  }

  extend type Employee {
    identityDocuments: [IdentityDocument!]!
    payrollProfile: PayrollProfile
  }

  input MyProfileUpdateInput {
    phone: String
    personalEmail: String
    dateOfBirth: String
    gender: Gender
    middleName: String
    displayName: String
    maritalStatus: String
    bloodGroup: String
    physicallyHandicapped: Boolean
    nationality: String
    workNumber: String
    residenceNumber: String
    currentAddress: String
    permanentAddress: String
    professionalSummary: String
    totalWorkExperienceBeforeJoining: String
    whatILoveAboutJob: String
    interestsAndHobbies: String
    skills: [String!]
    education: [EmployeeEducationInput!]
    familyMembers: [EmployeeFamilyMemberInput!]
    previousExperience: [EmployeeExperienceInput!]
    jobDetails: EmployeeJobProfileDetailsInput
  }

  extend type Query {
    myProfile: Employee
  }

  type ProfilePhotoUpload {
    uploadUrl: String!
    objectKey: String!
  }

  extend type Mutation {
    createProfilePhotoUploadUrl(contentType: String!, fileSize: Int!): ProfilePhotoUpload!
    registerProfilePhoto(objectKey: ID!): Boolean!
    removeProfilePhoto: Boolean!
    updateMyProfile(input: MyProfileUpdateInput!): Employee!
    updateEmployeeProfile(employeeId: ID!, input: MyProfileUpdateInput!): Employee!
    saveIdentityDocument(employeeId: ID!, input: IdentityDocumentInput!): IdentityDocument!
    verifyIdentityDocument(id: ID!, verified: Boolean!): IdentityDocument!
    createIdentityDocumentUploadUrl(documentId: ID!, fileName: String!, contentType: String!, fileSize: Int!): IdentityDocumentUpload!
    registerIdentityDocumentFile(documentId: ID!, objectKey: String!, fileName: String!, contentType: String!, fileSize: Int!): IdentityDocumentFile!
    getIdentityDocumentDownloadUrl(fileId: ID!): IdentityDocumentDownload!
    removeIdentityDocumentFile(fileId: ID!): Boolean!
    upsertPayrollProfile(employeeId: ID!, input: PayrollProfileInput!): PayrollProfile!
  }
`;
