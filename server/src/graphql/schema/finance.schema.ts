export const financeTypeDefs = `#graphql
  enum PaymentMode { BANK_TRANSFER CHEQUE CASH }
  enum PayCycle { MONTHLY BIWEEKLY WEEKLY }
  enum TaxRegime { NEW OLD }
  enum IdentityDocumentType { PAN AADHAAR }
  enum IdentitySlot { PAN PHOTO_ID ADDRESS_PROOF }

  type PayrollCycleSummary {
    year: Int!
    month: Int!
    periodStart: String!
    periodEnd: String!
    workingDays: Float!
    lossOfPayDays: Float!
  }

  type PaymentInfo {
    mode: PaymentMode!
    bankName: String
    accountNumber: String
    ifsc: String
    accountHolder: String
    branch: String
  }

  type PfInfo {
    enabled: Boolean!
    number: String
    uan: String
    joinedAt: String
    accountName: String
  }

  type EsiInfo {
    eligible: Boolean!
    number: String
  }

  type LwfInfo {
    enabled: Boolean!
  }

  type StatutoryInfo {
    pf: PfInfo!
    esi: EsiInfo!
    lwf: LwfInfo!
  }

  type IdentityDocument {
    id: ID!
    slot: IdentitySlot!
    type: IdentityDocumentType!
    maskedNumber: String!
    fullNumber: String # decrypted only for the owner and HR roles; the UI masks it and reveals on demand
    nameOnDocument: String!
    dateOfBirth: String
    parentName: String
    address: String
    gender: Gender
    enrollmentNumber: String
    fileCount: Int!
    verified: Boolean!
    verifiedAt: String
  }

  type FinanceSummary {
    lastPayrollCycle: PayrollCycleSummary
    payment: PaymentInfo!
    statutory: StatutoryInfo!
    identityDocuments: [IdentityDocument!]!
  }

  type SalaryComponent {
    name: String!
    annualAmount: Float!
  }

  type SalaryRevision {
    id: ID!
    effectiveFrom: String!
    isCurrent: Boolean!
    annualAmount: Float!
    components: [SalaryComponent!]!
  }

  type MySalary {
    payCycle: PayCycle!
    taxRegime: TaxRegime!
    currentAnnualCompensation: Float
    revisions: [SalaryRevision!]!
  }

  type PayslipLine {
    name: String!
    amount: Float!
  }

  type PayslipEmployeeDetails {
    companyName: String
    employeeCode: String
    employeeName: String
    dateJoined: String
    department: String
    designation: String
    paymentMode: PaymentMode
    bankName: String
    ifsc: String
    bankAccountMasked: String
    uan: String
    pfNumber: String
    esiNumber: String
    panMasked: String
  }

  type Payslip {
    id: ID!
    year: Int!
    month: Int!
    periodStart: String!
    periodEnd: String!
    totalWorkingDays: Float!
    lossOfPayDays: Float!
    payableDays: Float!
    earnings: [PayslipLine!]!
    contributions: [PayslipLine!]!
    totalEarnings: Float!
    totalContributions: Float!
    netPay: Float!
    details: PayslipEmployeeDetails!
    publishedAt: String!
  }

  type PayrollProfile {
    id: ID!
    employeeId: ID!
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

  # Omitted fields keep their stored value; null clears an optional field.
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

  input IdentityDocumentInput {
    slot: IdentitySlot!
    type: IdentityDocumentType!
    number: String!
    nameOnDocument: String!
    dateOfBirth: String
    parentName: String
    address: String
    gender: Gender
    enrollmentNumber: String
    fileCount: Int
    verified: Boolean
  }

  input SalaryComponentInput {
    name: String!
    annualAmount: Float!
  }

  input SalaryRevisionInput {
    effectiveFrom: String!
    components: [SalaryComponentInput!]!
  }

  input PayslipLineInput {
    name: String!
    amount: Float!
  }

  input PublishPayslipInput {
    year: Int!
    month: Int!
    totalWorkingDays: Float!
    lossOfPayDays: Float
    earnings: [PayslipLineInput!]!
    contributions: [PayslipLineInput!]
  }

  type EmployeeFinance {
    payrollProfile: PayrollProfile
    identityDocuments: [IdentityDocument!]!
    revisions: [SalaryRevision!]!
    payslips: [Payslip!]! # newest first, at most 60
  }

  extend type Query {
    employeeFinance(employeeId: ID!): EmployeeFinance! # HR roles only
    myFinanceSummary: FinanceSummary!
    mySalary: MySalary!
    myPayslips(year: Int): [Payslip!]!
    myPayslipYears: [Int!]!
  }

  extend type Mutation {
    setPayrollProfile(employeeId: ID!, input: PayrollProfileInput!): PayrollProfile!
    setIdentityDocument(employeeId: ID!, input: IdentityDocumentInput!): IdentityDocument!
    addSalaryRevision(employeeId: ID!, input: SalaryRevisionInput!): SalaryRevision!
    removeSalaryRevision(id: ID!): Boolean!
    publishPayslip(employeeId: ID!, input: PublishPayslipInput!): Payslip!
    deletePayslip(id: ID!): Boolean!
  }
`;
