import type { GraphQLResolveInfo } from 'graphql';
import type { GraphQLContext } from '../context';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
};

export type AdjustLeaveBalanceInput = {
  days: Scalars['Float']['input'];
  employeeId: Scalars['ID']['input'];
  leaveTypeId: Scalars['ID']['input'];
  reason: Scalars['String']['input'];
  year: Scalars['Int']['input'];
};

export type AllocatedProject = {
  __typename?: 'AllocatedProject';
  clientName?: Maybe<Scalars['String']['output']>;
  code: Scalars['String']['output'];
  endsOn?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  managers: Array<EmployeeRef>;
  name: Scalars['String']['output'];
  role: ProjectRole;
  startsOn?: Maybe<Scalars['String']['output']>;
  status: ProjectStatus;
  tasks: Array<ProjectTask>;
};

export type Anniversary = {
  __typename?: 'Anniversary';
  day: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  month: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  years: Scalars['Int']['output'];
};

export type ApplyLeaveInput = {
  fromDate: Scalars['String']['input'];
  halfDay?: InputMaybe<HalfDayPart>;
  leaveTypeId: Scalars['ID']['input'];
  reason: Scalars['String']['input'];
  toDate: Scalars['String']['input'];
};

export type Arrival = {
  __typename?: 'Arrival';
  lateSeconds: Scalars['Int']['output'];
  onTime: Scalars['Boolean']['output'];
};

export type Attendance = {
  __typename?: 'Attendance';
  arrival?: Maybe<Arrival>;
  breakMinutes: Scalars['Int']['output'];
  date: Scalars['String']['output'];
  effectiveMinutes: Scalars['Int']['output'];
  employee: EmployeeRef;
  grossMinutes: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  openSince?: Maybe<Scalars['String']['output']>;
  sessions: Array<AttendanceSession>;
  shift?: Maybe<Shift>;
  status: AttendanceStatus;
  workMinutes: Scalars['Int']['output'];
};

export type AttendanceLogDay = {
  __typename?: 'AttendanceLogDay';
  attendance?: Maybe<Attendance>;
  date: Scalars['String']['output'];
  kind: LogDayKind;
  leave?: Maybe<LogLeave>;
  regularizationStatus?: Maybe<RegularizationStatus>;
};

export type AttendancePage = {
  __typename?: 'AttendancePage';
  items: Array<Attendance>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type AttendanceSession = {
  __typename?: 'AttendanceSession';
  clockIn: Scalars['String']['output'];
  clockOut?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  source: SessionSource;
};

export type AttendanceStatBlock = {
  __typename?: 'AttendanceStatBlock';
  avgMinutesPerDay: Scalars['Int']['output'];
  onTimePercent: Scalars['Int']['output'];
};

export type AttendanceStats = {
  __typename?: 'AttendanceStats';
  me: AttendanceStatBlock;
  team: AttendanceStatBlock;
};

export type AttendanceStatus =
  | 'ABSENT'
  | 'HALF_DAY'
  | 'HOLIDAY'
  | 'ON_LEAVE'
  | 'PRESENT'
  | 'WEEKEND';

export type AuditLog = {
  __typename?: 'AuditLog';
  action: Scalars['String']['output'];
  actorEmail?: Maybe<Scalars['String']['output']>;
  changes?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  entity: Scalars['String']['output'];
  entityId?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
};

export type AuditLogPage = {
  __typename?: 'AuditLogPage';
  items: Array<AuditLog>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type BankAccount = {
  __typename?: 'BankAccount';
  accountHolder: Scalars['String']['output'];
  accountLast4: Scalars['String']['output'];
  accountNumber?: Maybe<Scalars['String']['output']>;
  bankName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  ifsc: Scalars['String']['output'];
};

export type BankAccountInput = {
  accountHolder: Scalars['String']['input'];
  accountNumber: Scalars['String']['input'];
  bankName: Scalars['String']['input'];
  ifsc: Scalars['String']['input'];
};

export type Birthday = {
  __typename?: 'Birthday';
  day: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  month: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type BusinessUnit = {
  __typename?: 'BusinessUnit';
  code: Scalars['String']['output'];
  employeeCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

export type BusinessUnitPage = {
  __typename?: 'BusinessUnitPage';
  items: Array<BusinessUnit>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type Company = {
  __typename?: 'Company';
  id: Scalars['ID']['output'];
  legalName?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
};

export type CostCentre = {
  __typename?: 'CostCentre';
  code: Scalars['String']['output'];
  employeeCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

export type CostCentrePage = {
  __typename?: 'CostCentrePage';
  items: Array<CostCentre>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type CreateEmployeeInput = {
  businessUnitId?: InputMaybe<Scalars['ID']['input']>;
  costCentreId?: InputMaybe<Scalars['ID']['input']>;
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  departmentId: Scalars['ID']['input'];
  designationId: Scalars['ID']['input'];
  email: Scalars['String']['input'];
  employmentType?: InputMaybe<EmploymentType>;
  firstName: Scalars['String']['input'];
  gender?: InputMaybe<Gender>;
  joinedAt: Scalars['String']['input'];
  lastName: Scalars['String']['input'];
  locationId: Scalars['ID']['input'];
  managerId?: InputMaybe<Scalars['ID']['input']>;
  personalEmail?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  probationEndsAt?: InputMaybe<Scalars['String']['input']>;
  secondaryManagerId?: InputMaybe<Scalars['ID']['input']>;
  teamId?: InputMaybe<Scalars['ID']['input']>;
};

export type DashboardStats = {
  __typename?: 'DashboardStats';
  activeEmployees: Scalars['Int']['output'];
  exitedEmployees: Scalars['Int']['output'];
  newJoiners: Array<NewJoiner>;
  onLeaveToday: Scalars['Int']['output'];
  onNoticeEmployees: Scalars['Int']['output'];
  pendingApprovals: Scalars['Int']['output'];
  presentToday: Scalars['Int']['output'];
  today: Scalars['String']['output'];
  totalEmployees: Scalars['Int']['output'];
  upcomingAnniversaries: Array<Anniversary>;
  upcomingBirthdays: Array<Birthday>;
};

export type Department = {
  __typename?: 'Department';
  children: Array<Department>;
  employeeCount: Scalars['Int']['output'];
  headId?: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  parentId?: Maybe<Scalars['ID']['output']>;
};

export type DepartmentPage = {
  __typename?: 'DepartmentPage';
  items: Array<Department>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type Designation = {
  __typename?: 'Designation';
  employeeCount: Scalars['Int']['output'];
  grade?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  level?: Maybe<Scalars['Int']['output']>;
  title: Scalars['String']['output'];
};

export type DesignationPage = {
  __typename?: 'DesignationPage';
  items: Array<Designation>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type DirectoryEmployee = {
  __typename?: 'DirectoryEmployee';
  businessUnit?: Maybe<Scalars['String']['output']>;
  costCentre?: Maybe<Scalars['String']['output']>;
  department: Scalars['String']['output'];
  designation: Scalars['String']['output'];
  employeeCode: Scalars['String']['output'];
  employmentType: EmploymentType;
  firstName: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  joinedAt: Scalars['String']['output'];
  lastName: Scalars['String']['output'];
  location: Scalars['String']['output'];
  manager?: Maybe<DirectoryPerson>;
  phone?: Maybe<Scalars['String']['output']>;
  profilePhotoUrl?: Maybe<Scalars['String']['output']>;
  reportsCount: Scalars['Int']['output'];
  secondaryManager?: Maybe<DirectoryPerson>;
  status: EmploymentStatus;
  team?: Maybe<Scalars['String']['output']>;
  workEmail: Scalars['String']['output'];
};

export type DirectoryPage = {
  __typename?: 'DirectoryPage';
  items: Array<DirectoryEmployee>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type DirectoryPerson = {
  __typename?: 'DirectoryPerson';
  designation: Scalars['String']['output'];
  employeeCode: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
};

export type DirectorySortDirection =
  | 'ASC'
  | 'DESC';

export type DirectorySortField =
  | 'CODE'
  | 'JOINED_AT'
  | 'NAME';

export type EmergencyContact = {
  __typename?: 'EmergencyContact';
  id: Scalars['ID']['output'];
  isPrimary: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  phone: Scalars['String']['output'];
  relationship: Scalars['String']['output'];
};

export type EmergencyContactInput = {
  isPrimary?: InputMaybe<Scalars['Boolean']['input']>;
  name: Scalars['String']['input'];
  phone: Scalars['String']['input'];
  relationship: Scalars['String']['input'];
};

export type Employee = {
  __typename?: 'Employee';
  bankAccount?: Maybe<BankAccount>;
  businessUnit?: Maybe<BusinessUnit>;
  costCentre?: Maybe<CostCentre>;
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  department: Department;
  designation: Designation;
  email: Scalars['String']['output'];
  emergencyContacts: Array<EmergencyContact>;
  employeeCode: Scalars['String']['output'];
  employmentType?: Maybe<EmploymentType>;
  exitedAt?: Maybe<Scalars['String']['output']>;
  firstName: Scalars['String']['output'];
  gender?: Maybe<Gender>;
  hasOwnProfilePhoto: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  identityDocuments: Array<IdentityDocument>;
  joinedAt?: Maybe<Scalars['String']['output']>;
  lastName: Scalars['String']['output'];
  location: Location;
  manager?: Maybe<EmployeeRef>;
  payrollProfile?: Maybe<PayrollProfile>;
  personalEmail?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  probationEndsAt?: Maybe<Scalars['String']['output']>;
  profileDetails: EmployeeProfileDetails;
  profilePhotoUrl?: Maybe<Scalars['String']['output']>;
  role: Role;
  secondLevelManager?: Maybe<EmployeeRef>;
  secondaryManager?: Maybe<EmployeeRef>;
  status: EmploymentStatus;
  team?: Maybe<Team>;
};

export type EmployeeClockStatus =
  | 'CLOCKED_IN'
  | 'CLOCKED_OUT'
  | 'NOT_IN_YET'
  | 'REMOTE_CLOCKED_IN';

export type EmployeeEducation = {
  __typename?: 'EmployeeEducation';
  branch?: Maybe<Scalars['String']['output']>;
  completedAt?: Maybe<Scalars['String']['output']>;
  degree?: Maybe<Scalars['String']['output']>;
  grade?: Maybe<Scalars['String']['output']>;
  institution?: Maybe<Scalars['String']['output']>;
  location?: Maybe<Scalars['String']['output']>;
  qualification: Scalars['String']['output'];
  startedAt?: Maybe<Scalars['String']['output']>;
};

export type EmployeeEducationInput = {
  branch?: InputMaybe<Scalars['String']['input']>;
  completedAt?: InputMaybe<Scalars['String']['input']>;
  degree?: InputMaybe<Scalars['String']['input']>;
  grade?: InputMaybe<Scalars['String']['input']>;
  institution?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<Scalars['String']['input']>;
  qualification: Scalars['String']['input'];
  startedAt?: InputMaybe<Scalars['String']['input']>;
};

export type EmployeeExperience = {
  __typename?: 'EmployeeExperience';
  companyName: Scalars['String']['output'];
  endDate?: Maybe<Scalars['String']['output']>;
  jobTitle?: Maybe<Scalars['String']['output']>;
  startDate?: Maybe<Scalars['String']['output']>;
  totalTenure?: Maybe<Scalars['String']['output']>;
};

export type EmployeeExperienceInput = {
  companyName: Scalars['String']['input'];
  endDate?: InputMaybe<Scalars['String']['input']>;
  jobTitle?: InputMaybe<Scalars['String']['input']>;
  startDate?: InputMaybe<Scalars['String']['input']>;
  totalTenure?: InputMaybe<Scalars['String']['input']>;
};

export type EmployeeFamilyMember = {
  __typename?: 'EmployeeFamilyMember';
  contactNumber?: Maybe<Scalars['String']['output']>;
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  relation: Scalars['String']['output'];
};

export type EmployeeFamilyMemberInput = {
  contactNumber?: InputMaybe<Scalars['String']['input']>;
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  relation: Scalars['String']['input'];
};

export type EmployeeFinance = {
  __typename?: 'EmployeeFinance';
  identityDocuments: Array<IdentityDocument>;
  payrollProfile?: Maybe<PayrollProfile>;
  payslips: Array<Payslip>;
  revisions: Array<SalaryRevision>;
};

export type EmployeeJobProfileDetails = {
  __typename?: 'EmployeeJobProfileDetails';
  airTicketPolicy?: Maybe<Scalars['String']['output']>;
  attendanceNumber?: Maybe<Scalars['String']['output']>;
  attendancePenalizationPolicy?: Maybe<Scalars['String']['output']>;
  attendanceTimeTrackingPolicy?: Maybe<Scalars['String']['output']>;
  band?: Maybe<Scalars['String']['output']>;
  contractStatus?: Maybe<Scalars['String']['output']>;
  expensePolicy?: Maybe<Scalars['String']['output']>;
  grade?: Maybe<Scalars['String']['output']>;
  hiringType?: Maybe<Scalars['String']['output']>;
  holidayCalendar?: Maybe<Scalars['String']['output']>;
  joiningEntity?: Maybe<Scalars['String']['output']>;
  leavePlan?: Maybe<Scalars['String']['output']>;
  loanPolicy?: Maybe<Scalars['String']['output']>;
  noticePeriod?: Maybe<Scalars['String']['output']>;
  overtime?: Maybe<Scalars['String']['output']>;
  payBand?: Maybe<Scalars['String']['output']>;
  payGrade?: Maybe<Scalars['String']['output']>;
  payrollTimeSource?: Maybe<Scalars['String']['output']>;
  secondaryJobTitle?: Maybe<Scalars['String']['output']>;
  shift?: Maybe<Scalars['String']['output']>;
  shiftAllowancePolicy?: Maybe<Scalars['String']['output']>;
  shiftWeeklyOffRule?: Maybe<Scalars['String']['output']>;
  timeType?: Maybe<Scalars['String']['output']>;
  timesheetPolicy?: Maybe<Scalars['String']['output']>;
  weeklyOffPolicy?: Maybe<Scalars['String']['output']>;
  workerType?: Maybe<Scalars['String']['output']>;
};

export type EmployeeJobProfileDetailsInput = {
  airTicketPolicy?: InputMaybe<Scalars['String']['input']>;
  attendanceNumber?: InputMaybe<Scalars['String']['input']>;
  attendancePenalizationPolicy?: InputMaybe<Scalars['String']['input']>;
  attendanceTimeTrackingPolicy?: InputMaybe<Scalars['String']['input']>;
  band?: InputMaybe<Scalars['String']['input']>;
  contractStatus?: InputMaybe<Scalars['String']['input']>;
  expensePolicy?: InputMaybe<Scalars['String']['input']>;
  grade?: InputMaybe<Scalars['String']['input']>;
  hiringType?: InputMaybe<Scalars['String']['input']>;
  holidayCalendar?: InputMaybe<Scalars['String']['input']>;
  joiningEntity?: InputMaybe<Scalars['String']['input']>;
  leavePlan?: InputMaybe<Scalars['String']['input']>;
  loanPolicy?: InputMaybe<Scalars['String']['input']>;
  noticePeriod?: InputMaybe<Scalars['String']['input']>;
  overtime?: InputMaybe<Scalars['String']['input']>;
  payBand?: InputMaybe<Scalars['String']['input']>;
  payGrade?: InputMaybe<Scalars['String']['input']>;
  payrollTimeSource?: InputMaybe<Scalars['String']['input']>;
  secondaryJobTitle?: InputMaybe<Scalars['String']['input']>;
  shift?: InputMaybe<Scalars['String']['input']>;
  shiftAllowancePolicy?: InputMaybe<Scalars['String']['input']>;
  shiftWeeklyOffRule?: InputMaybe<Scalars['String']['input']>;
  timeType?: InputMaybe<Scalars['String']['input']>;
  timesheetPolicy?: InputMaybe<Scalars['String']['input']>;
  weeklyOffPolicy?: InputMaybe<Scalars['String']['input']>;
  workerType?: InputMaybe<Scalars['String']['input']>;
};

export type EmployeePage = {
  __typename?: 'EmployeePage';
  items: Array<Employee>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type EmployeeProfile = {
  __typename?: 'EmployeeProfile';
  firstName: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
  profilePhotoUrl?: Maybe<Scalars['String']['output']>;
};

export type EmployeeProfileDetails = {
  __typename?: 'EmployeeProfileDetails';
  bloodGroup?: Maybe<Scalars['String']['output']>;
  currentAddress?: Maybe<Scalars['String']['output']>;
  displayName?: Maybe<Scalars['String']['output']>;
  education: Array<EmployeeEducation>;
  familyMembers: Array<EmployeeFamilyMember>;
  interestsAndHobbies?: Maybe<Scalars['String']['output']>;
  jobDetails: EmployeeJobProfileDetails;
  maritalStatus?: Maybe<Scalars['String']['output']>;
  middleName?: Maybe<Scalars['String']['output']>;
  nationality?: Maybe<Scalars['String']['output']>;
  permanentAddress?: Maybe<Scalars['String']['output']>;
  physicallyHandicapped?: Maybe<Scalars['Boolean']['output']>;
  previousExperience: Array<EmployeeExperience>;
  professionalSummary?: Maybe<Scalars['String']['output']>;
  residenceNumber?: Maybe<Scalars['String']['output']>;
  skills: Array<Scalars['String']['output']>;
  totalWorkExperienceBeforeJoining?: Maybe<Scalars['String']['output']>;
  whatILoveAboutJob?: Maybe<Scalars['String']['output']>;
  workNumber?: Maybe<Scalars['String']['output']>;
};

export type EmployeeRef = {
  __typename?: 'EmployeeRef';
  employeeCode: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
};

export type EmploymentStatus =
  | 'ACTIVE'
  | 'EXITED'
  | 'ON_NOTICE';

export type EmploymentType =
  | 'CONTRACT'
  | 'FULL_TIME'
  | 'INTERN'
  | 'PART_TIME';

export type EntryStatus =
  | 'APPROVED'
  | 'DRAFT'
  | 'REJECTED'
  | 'SUBMITTED';

export type EsiInfo = {
  __typename?: 'EsiInfo';
  eligible: Scalars['Boolean']['output'];
  number?: Maybe<Scalars['String']['output']>;
};

export type FeedbackCategory =
  | 'COLLABORATION'
  | 'IMPROVEMENT'
  | 'RECOGNITION'
  | 'STRENGTH';

export type FeedbackVisibility =
  | 'PRIVATE'
  | 'SHARED';

export type FinanceSummary = {
  __typename?: 'FinanceSummary';
  identityDocuments: Array<IdentityDocument>;
  lastPayrollCycle?: Maybe<PayrollCycleSummary>;
  payment: PaymentInfo;
  statutory: StatutoryInfo;
};

export type Gender =
  | 'FEMALE'
  | 'MALE'
  | 'OTHER';

export type GoalApprovalDecision =
  | 'APPROVE'
  | 'REJECT';

export type GoalApprovalStatus =
  | 'APPROVED'
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'REJECTED';

export type GoalChangeDecision =
  | 'APPROVE'
  | 'REJECT';

export type GoalChangeRequest = {
  __typename?: 'GoalChangeRequest';
  createdAt: Scalars['String']['output'];
  goal: PerformanceGoal;
  id: Scalars['ID']['output'];
  keyResultId?: Maybe<Scalars['ID']['output']>;
  keyResultName?: Maybe<Scalars['String']['output']>;
  requestedChanges?: Maybe<Scalars['String']['output']>;
  requester?: Maybe<PerformanceEmployee>;
  type: GoalChangeType;
};

export type GoalChangeType =
  | 'DELETE_GOAL'
  | 'DELETE_KEY_RESULT'
  | 'EDIT_GOAL'
  | 'EDIT_KEY_RESULT';

export type GoalDataSource =
  | 'GITHUB'
  | 'JIRA'
  | 'SALESFORCE';

export type GoalHistory = {
  __typename?: 'GoalHistory';
  actor?: Maybe<PerformanceEmployee>;
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  progress: Scalars['Int']['output'];
  status: PerformanceGoalStatus;
};

export type GoalKeyResult = {
  __typename?: 'GoalKeyResult';
  completed: Scalars['Boolean']['output'];
  details: GoalKeyResultDetails;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  position: Scalars['Int']['output'];
};

export type GoalKeyResultCreateInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  dueAt: Scalars['String']['input'];
  name: Scalars['String']['input'];
  priority: GoalPriority;
  scope: GoalScope;
  startsAt: Scalars['String']['input'];
  successMetric: SuccessMetricInput;
};

export type GoalKeyResultDetails = {
  __typename?: 'GoalKeyResultDetails';
  deletionRequested: Scalars['Boolean']['output'];
  description?: Maybe<Scalars['String']['output']>;
  dueAt: Scalars['String']['output'];
  employee?: Maybe<PerformanceEmployee>;
  priority: GoalPriority;
  progress: Scalars['Int']['output'];
  scope: GoalScope;
  startsAt: Scalars['String']['output'];
  successMetric?: Maybe<SuccessMetric>;
};

export type GoalKeyResultUpdateInput = {
  comment?: InputMaybe<Scalars['String']['input']>;
  completed?: InputMaybe<Scalars['Boolean']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  dueAt?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  priority?: InputMaybe<GoalPriority>;
  progress?: InputMaybe<Scalars['Int']['input']>;
  scope?: InputMaybe<GoalScope>;
  startsAt?: InputMaybe<Scalars['String']['input']>;
  successMetric?: InputMaybe<SuccessMetricInput>;
};

export type GoalPriority =
  | 'CRITICAL'
  | 'HIGH'
  | 'LOW'
  | 'MEDIUM';

export type GoalProgressDirection =
  | 'DECREASE_FROM'
  | 'INCREASE_FROM';

export type GoalProgressType =
  | 'CURRENCY'
  | 'NUMBER'
  | 'PERCENTAGE';

export type GoalScope =
  | 'INDIVIDUAL'
  | 'ORGANIZATION';

export type HalfDayPart =
  | 'FIRST_HALF'
  | 'SECOND_HALF';

export type IdentityDocument = {
  __typename?: 'IdentityDocument';
  address?: Maybe<Scalars['String']['output']>;
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  enrollmentNumber?: Maybe<Scalars['String']['output']>;
  fileCount: Scalars['Int']['output'];
  files: Array<IdentityDocumentFile>;
  fullNumber?: Maybe<Scalars['String']['output']>;
  gender?: Maybe<Gender>;
  id: Scalars['ID']['output'];
  maskedNumber: Scalars['String']['output'];
  nameOnDocument: Scalars['String']['output'];
  number?: Maybe<Scalars['String']['output']>;
  numberLast4: Scalars['String']['output'];
  parentName?: Maybe<Scalars['String']['output']>;
  slot: IdentitySlot;
  type: IdentityDocumentType;
  verified: Scalars['Boolean']['output'];
  verifiedAt?: Maybe<Scalars['String']['output']>;
};

export type IdentityDocumentDownload = {
  __typename?: 'IdentityDocumentDownload';
  downloadUrl: Scalars['String']['output'];
};

export type IdentityDocumentFile = {
  __typename?: 'IdentityDocumentFile';
  contentType: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  fileName: Scalars['String']['output'];
  fileSize: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
};

export type IdentityDocumentInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  enrollmentNumber?: InputMaybe<Scalars['String']['input']>;
  fileCount?: InputMaybe<Scalars['Int']['input']>;
  gender?: InputMaybe<Gender>;
  nameOnDocument: Scalars['String']['input'];
  number: Scalars['String']['input'];
  parentName?: InputMaybe<Scalars['String']['input']>;
  slot: IdentitySlot;
  type: IdentityDocumentType;
  verified?: InputMaybe<Scalars['Boolean']['input']>;
};

export type IdentityDocumentType =
  | 'AADHAAR'
  | 'PAN';

export type IdentityDocumentUpload = {
  __typename?: 'IdentityDocumentUpload';
  objectKey: Scalars['String']['output'];
  uploadUrl: Scalars['String']['output'];
};

export type IdentitySlot =
  | 'ADDRESS_PROOF'
  | 'PAN'
  | 'PHOTO_ID';

export type LeaveAccrual =
  | 'MONTHLY'
  | 'UPFRONT';

export type LeaveBalance = {
  __typename?: 'LeaveBalance';
  accruedSoFar: Scalars['Float']['output'];
  allocated: Scalars['Float']['output'];
  annualQuota: Scalars['Float']['output'];
  available: Scalars['Float']['output'];
  carriedOver: Scalars['Float']['output'];
  id: Scalars['ID']['output'];
  leaveType: LeaveType;
  pending: Scalars['Float']['output'];
  used: Scalars['Float']['output'];
  year: Scalars['Int']['output'];
};

export type LeaveCalendarDay = {
  __typename?: 'LeaveCalendarDay';
  date: Scalars['String']['output'];
  group: LeaveCalendarGroup;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  year: Scalars['Int']['output'];
};

export type LeaveCalendarDayInput = {
  date: Scalars['String']['input'];
  group: LeaveCalendarGroup;
  name: Scalars['String']['input'];
  year: Scalars['Int']['input'];
};

export type LeaveCalendarEmployee = {
  __typename?: 'LeaveCalendarEmployee';
  employeeCode: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  group: LeaveCalendarGroup;
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
};

export type LeaveCalendarGroup =
  | 'PERMANENT'
  | 'TRAINEE';

export type LeaveCalendarScope =
  | 'MINE'
  | 'ORG'
  | 'TEAM';

export type LeaveDecision =
  | 'APPROVE'
  | 'REJECT';

export type LeaveEmployee = {
  __typename?: 'LeaveEmployee';
  employeeCode: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
};

export type LeaveRequest = {
  __typename?: 'LeaveRequest';
  cancelReason?: Maybe<Scalars['String']['output']>;
  cancelledAt?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  days: Scalars['Float']['output'];
  employee: LeaveEmployee;
  fromDate: Scalars['String']['output'];
  halfDay?: Maybe<HalfDayPart>;
  id: Scalars['ID']['output'];
  leaveType: LeaveType;
  reason: Scalars['String']['output'];
  reviewNote?: Maybe<Scalars['String']['output']>;
  reviewedAt?: Maybe<Scalars['String']['output']>;
  reviewedBy?: Maybe<LeaveEmployee>;
  status: LeaveStatus;
  toDate: Scalars['String']['output'];
};

export type LeaveRequestList = {
  __typename?: 'LeaveRequestList';
  items: Array<LeaveRequest>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type LeaveRequestPage = {
  __typename?: 'LeaveRequestPage';
  items: Array<LeaveRequest>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type LeaveStatus =
  | 'APPROVED'
  | 'CANCELLED'
  | 'PENDING'
  | 'REJECTED';

export type LeaveType = {
  __typename?: 'LeaveType';
  accrual: LeaveAccrual;
  allowHalfDay: Scalars['Boolean']['output'];
  annualQuota: Scalars['Float']['output'];
  applicableGender?: Maybe<Gender>;
  backdatedLimitDays?: Maybe<Scalars['Int']['output']>;
  carryForward: Scalars['Boolean']['output'];
  code: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  isPaid: Scalars['Boolean']['output'];
  isUnlimited: Scalars['Boolean']['output'];
  maxCarryForward?: Maybe<Scalars['Float']['output']>;
  maxConsecutiveDays?: Maybe<Scalars['Int']['output']>;
  minNoticeDays: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type LeaveTypeInput = {
  accrual?: InputMaybe<LeaveAccrual>;
  allowHalfDay?: InputMaybe<Scalars['Boolean']['input']>;
  annualQuota: Scalars['Float']['input'];
  applicableGender?: InputMaybe<Gender>;
  backdatedLimitDays?: InputMaybe<Scalars['Int']['input']>;
  carryForward?: InputMaybe<Scalars['Boolean']['input']>;
  code: Scalars['String']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  isPaid?: InputMaybe<Scalars['Boolean']['input']>;
  isUnlimited?: InputMaybe<Scalars['Boolean']['input']>;
  maxCarryForward?: InputMaybe<Scalars['Float']['input']>;
  maxConsecutiveDays?: InputMaybe<Scalars['Int']['input']>;
  minNoticeDays?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
};

export type LeaveTypeUpdateInput = {
  accrual?: InputMaybe<LeaveAccrual>;
  allowHalfDay?: InputMaybe<Scalars['Boolean']['input']>;
  annualQuota?: InputMaybe<Scalars['Float']['input']>;
  applicableGender?: InputMaybe<Gender>;
  backdatedLimitDays?: InputMaybe<Scalars['Int']['input']>;
  carryForward?: InputMaybe<Scalars['Boolean']['input']>;
  code?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  isPaid?: InputMaybe<Scalars['Boolean']['input']>;
  isUnlimited?: InputMaybe<Scalars['Boolean']['input']>;
  maxCarryForward?: InputMaybe<Scalars['Float']['input']>;
  maxConsecutiveDays?: InputMaybe<Scalars['Int']['input']>;
  minNoticeDays?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type Location = {
  __typename?: 'Location';
  address?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  employeeCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

export type LocationPage = {
  __typename?: 'LocationPage';
  items: Array<Location>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type LogDayKind =
  | 'LEAVE'
  | 'NO_RECORD'
  | 'WEEKLY_OFF'
  | 'WORKDAY';

export type LogLeave = {
  __typename?: 'LogLeave';
  halfDay?: Maybe<HalfDayPart>;
  leaveType: Scalars['String']['output'];
};

export type LwfInfo = {
  __typename?: 'LwfInfo';
  enabled: Scalars['Boolean']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  addEmergencyContact: EmergencyContact;
  addGoalKeyResult: Scalars['Boolean']['output'];
  addSalaryRevision: SalaryRevision;
  adjustLeaveBalance: LeaveBalance;
  allocateLeaveBalances: Scalars['Int']['output'];
  applyLeave: LeaveRequest;
  assignEmployeeOrganization: Employee;
  assignShift: Scalars['Boolean']['output'];
  bulkAssignEmployeeOrganization: Scalars['Int']['output'];
  cancelLeave: LeaveRequest;
  cancelRegularization: RegularizationRequest;
  changeEmployeeRole: Employee;
  clockIn: Attendance;
  clockOut: Attendance;
  createBusinessUnit: BusinessUnit;
  createCostCentre: CostCentre;
  createDepartment: Department;
  createDesignation: Designation;
  createEmployee: Employee;
  createFeedback: PerformanceFeedback;
  createGoal: PerformanceGoal;
  createIdentityDocumentUploadUrl: IdentityDocumentUpload;
  createLeaveType: LeaveType;
  createLocation: Location;
  createProfilePhotoUploadUrl: ProfilePhotoUpload;
  createProject: Project;
  createProjectTask: Project;
  createShift: Shift;
  createStoredDocumentUploadUrl: StoredDocumentUpload;
  createTeam: Team;
  deleteGoal: Scalars['Boolean']['output'];
  deleteGoalKeyResult: Scalars['Boolean']['output'];
  deleteLeaveCalendarDay: Scalars['Boolean']['output'];
  deletePayslip: Scalars['Boolean']['output'];
  exitEmployee: Employee;
  getIdentityDocumentDownloadUrl: IdentityDocumentDownload;
  getStoredDocumentDownloadUrl: StoredDocumentDownload;
  markAllNotificationsRead: Scalars['Int']['output'];
  markNotificationRead: Notification;
  publishPayslip: Payslip;
  reassignManager: Employee;
  registerIdentityDocumentFile: IdentityDocumentFile;
  registerProfilePhoto: Scalars['Boolean']['output'];
  registerStoredDocument: StoredDocument;
  removeEmergencyContact: Scalars['Boolean']['output'];
  removeIdentityDocumentFile: Scalars['Boolean']['output'];
  removeProfilePhoto: Scalars['Boolean']['output'];
  removeProjectMember: Project;
  removeSalaryRevision: Scalars['Boolean']['output'];
  removeStoredDocument: Scalars['Boolean']['output'];
  requestRegularization: RegularizationRequest;
  reviewGoal: PerformanceGoal;
  reviewGoalChangeRequest: Scalars['Boolean']['output'];
  reviewLeave: LeaveRequest;
  reviewRegularization: RegularizationRequest;
  reviewTimesheet: Scalars['Int']['output'];
  saveIdentityDocument: IdentityDocument;
  saveLeaveCalendarDay: LeaveCalendarDay;
  saveTimesheetEntries: Timesheet;
  setBankAccount: BankAccount;
  setDefaultShift: Shift;
  setEmployeeLeaveCalendarGroup: LeaveCalendarEmployee;
  setIdentityDocument: IdentityDocument;
  setLeaveTypeActive: LeaveType;
  setOrganizationUnitActive: Scalars['Boolean']['output'];
  setPayrollProfile: PayrollProfile;
  setProjectMember: Project;
  setProjectStatus: Project;
  setProjectTaskActive: Project;
  setShiftActive: Shift;
  submitTimesheet: Timesheet;
  updateBusinessUnit: BusinessUnit;
  updateCompany: Company;
  updateCostCentre: CostCentre;
  updateDepartment: Department;
  updateDesignation: Designation;
  updateEmergencyContact: EmergencyContact;
  updateEmployee: Employee;
  updateEmployeeProfile: Employee;
  updateGoal: PerformanceGoal;
  updateGoalKeyResult: GoalKeyResult;
  updateGoalProgress: PerformanceGoal;
  updateLeaveType: LeaveType;
  updateLocation: Location;
  updateMyProfile: Employee;
  updateProject: Project;
  updateProjectTask: Project;
  updateShift: Shift;
  updateTeam: Team;
  upsertPayrollProfile: PayrollProfile;
  verifyIdentityDocument: IdentityDocument;
};


export type MutationAddEmergencyContactArgs = {
  employeeId: Scalars['ID']['input'];
  input: EmergencyContactInput;
};


export type MutationAddGoalKeyResultArgs = {
  goalId: Scalars['ID']['input'];
  input: GoalKeyResultCreateInput;
};


export type MutationAddSalaryRevisionArgs = {
  employeeId: Scalars['ID']['input'];
  input: SalaryRevisionInput;
};


export type MutationAdjustLeaveBalanceArgs = {
  input: AdjustLeaveBalanceInput;
};


export type MutationAllocateLeaveBalancesArgs = {
  year: Scalars['Int']['input'];
};


export type MutationApplyLeaveArgs = {
  input: ApplyLeaveInput;
};


export type MutationAssignEmployeeOrganizationArgs = {
  input: OrganizationAssignmentInput;
};


export type MutationAssignShiftArgs = {
  employeeId: Scalars['ID']['input'];
  shiftId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationBulkAssignEmployeeOrganizationArgs = {
  inputs: Array<OrganizationAssignmentInput>;
};


export type MutationCancelLeaveArgs = {
  id: Scalars['ID']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
};


export type MutationCancelRegularizationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationChangeEmployeeRoleArgs = {
  id: Scalars['ID']['input'];
  role: Role;
};


export type MutationClockInArgs = {
  remote?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationCreateBusinessUnitArgs = {
  code: Scalars['String']['input'];
  name: Scalars['String']['input'];
};


export type MutationCreateCostCentreArgs = {
  code: Scalars['String']['input'];
  name: Scalars['String']['input'];
};


export type MutationCreateDepartmentArgs = {
  headId?: InputMaybe<Scalars['ID']['input']>;
  name: Scalars['String']['input'];
  parentId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationCreateDesignationArgs = {
  grade?: InputMaybe<Scalars['String']['input']>;
  level?: InputMaybe<Scalars['Int']['input']>;
  title: Scalars['String']['input'];
};


export type MutationCreateEmployeeArgs = {
  input: CreateEmployeeInput;
};


export type MutationCreateFeedbackArgs = {
  input: PerformanceFeedbackInput;
};


export type MutationCreateGoalArgs = {
  input: PerformanceGoalInput;
};


export type MutationCreateIdentityDocumentUploadUrlArgs = {
  contentType: Scalars['String']['input'];
  documentId: Scalars['ID']['input'];
  fileName: Scalars['String']['input'];
  fileSize: Scalars['Int']['input'];
};


export type MutationCreateLeaveTypeArgs = {
  input: LeaveTypeInput;
};


export type MutationCreateLocationArgs = {
  address?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};


export type MutationCreateProfilePhotoUploadUrlArgs = {
  contentType: Scalars['String']['input'];
  fileSize: Scalars['Int']['input'];
};


export type MutationCreateProjectArgs = {
  input: ProjectInput;
};


export type MutationCreateProjectTaskArgs = {
  input: ProjectTaskInput;
  projectId: Scalars['ID']['input'];
};


export type MutationCreateShiftArgs = {
  input: ShiftInput;
};


export type MutationCreateStoredDocumentUploadUrlArgs = {
  contentType: Scalars['String']['input'];
  fileName: Scalars['String']['input'];
  fileSize: Scalars['Int']['input'];
  target: StoredDocumentTargetInput;
};


export type MutationCreateTeamArgs = {
  departmentId: Scalars['ID']['input'];
  leadId?: InputMaybe<Scalars['ID']['input']>;
  name: Scalars['String']['input'];
};


export type MutationDeleteGoalArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteGoalKeyResultArgs = {
  goalId: Scalars['ID']['input'];
  keyResultId: Scalars['ID']['input'];
};


export type MutationDeleteLeaveCalendarDayArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePayslipArgs = {
  id: Scalars['ID']['input'];
};


export type MutationExitEmployeeArgs = {
  exitedAt: Scalars['String']['input'];
  id: Scalars['ID']['input'];
};


export type MutationGetIdentityDocumentDownloadUrlArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationGetStoredDocumentDownloadUrlArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationMarkNotificationReadArgs = {
  id: Scalars['ID']['input'];
};


export type MutationPublishPayslipArgs = {
  employeeId: Scalars['ID']['input'];
  input: PublishPayslipInput;
};


export type MutationReassignManagerArgs = {
  effectiveAt?: InputMaybe<Scalars['String']['input']>;
  employeeId: Scalars['ID']['input'];
  managerId?: InputMaybe<Scalars['ID']['input']>;
  reason?: InputMaybe<Scalars['String']['input']>;
  secondaryManagerId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationRegisterIdentityDocumentFileArgs = {
  contentType: Scalars['String']['input'];
  documentId: Scalars['ID']['input'];
  fileName: Scalars['String']['input'];
  fileSize: Scalars['Int']['input'];
  objectKey: Scalars['String']['input'];
};


export type MutationRegisterProfilePhotoArgs = {
  objectKey: Scalars['ID']['input'];
};


export type MutationRegisterStoredDocumentArgs = {
  contentType: Scalars['String']['input'];
  fileName: Scalars['String']['input'];
  fileSize: Scalars['Int']['input'];
  objectKey: Scalars['String']['input'];
  target: StoredDocumentTargetInput;
};


export type MutationRemoveEmergencyContactArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveIdentityDocumentFileArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationRemoveProjectMemberArgs = {
  employeeId: Scalars['ID']['input'];
  projectId: Scalars['ID']['input'];
};


export type MutationRemoveSalaryRevisionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveStoredDocumentArgs = {
  fileId: Scalars['ID']['input'];
};


export type MutationRequestRegularizationArgs = {
  input: RegularizationInput;
};


export type MutationReviewGoalArgs = {
  decision: GoalApprovalDecision;
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReviewGoalChangeRequestArgs = {
  decision: GoalChangeDecision;
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReviewLeaveArgs = {
  approve?: InputMaybe<Scalars['Boolean']['input']>;
  decision?: InputMaybe<LeaveDecision>;
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReviewRegularizationArgs = {
  approve: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReviewTimesheetArgs = {
  approve: Scalars['Boolean']['input'];
  employeeId: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['String']['input']>;
  taskId: Scalars['ID']['input'];
  weekStart: Scalars['String']['input'];
};


export type MutationSaveIdentityDocumentArgs = {
  employeeId: Scalars['ID']['input'];
  input: IdentityDocumentInput;
};


export type MutationSaveLeaveCalendarDayArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  input: LeaveCalendarDayInput;
};


export type MutationSaveTimesheetEntriesArgs = {
  entries: Array<TimesheetEntryInput>;
  weekStart: Scalars['String']['input'];
};


export type MutationSetBankAccountArgs = {
  employeeId: Scalars['ID']['input'];
  input: BankAccountInput;
};


export type MutationSetDefaultShiftArgs = {
  id: Scalars['ID']['input'];
};


export type MutationSetEmployeeLeaveCalendarGroupArgs = {
  employeeId: Scalars['ID']['input'];
  group: LeaveCalendarGroup;
};


export type MutationSetIdentityDocumentArgs = {
  employeeId: Scalars['ID']['input'];
  input: IdentityDocumentInput;
};


export type MutationSetLeaveTypeActiveArgs = {
  id: Scalars['ID']['input'];
  isActive: Scalars['Boolean']['input'];
};


export type MutationSetOrganizationUnitActiveArgs = {
  entity: Scalars['String']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['Boolean']['input'];
};


export type MutationSetPayrollProfileArgs = {
  employeeId: Scalars['ID']['input'];
  input: PayrollProfileInput;
};


export type MutationSetProjectMemberArgs = {
  employeeId: Scalars['ID']['input'];
  projectId: Scalars['ID']['input'];
  role?: InputMaybe<ProjectRole>;
};


export type MutationSetProjectStatusArgs = {
  id: Scalars['ID']['input'];
  status: ProjectStatus;
};


export type MutationSetProjectTaskActiveArgs = {
  id: Scalars['ID']['input'];
  isActive: Scalars['Boolean']['input'];
};


export type MutationSetShiftActiveArgs = {
  id: Scalars['ID']['input'];
  isActive: Scalars['Boolean']['input'];
};


export type MutationSubmitTimesheetArgs = {
  dates?: InputMaybe<Array<Scalars['String']['input']>>;
  weekStart: Scalars['String']['input'];
};


export type MutationUpdateBusinessUnitArgs = {
  code: Scalars['String']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
};


export type MutationUpdateCompanyArgs = {
  legalName?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};


export type MutationUpdateCostCentreArgs = {
  code: Scalars['String']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
};


export type MutationUpdateDepartmentArgs = {
  headId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
  parentId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationUpdateDesignationArgs = {
  grade?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  level?: InputMaybe<Scalars['Int']['input']>;
  title: Scalars['String']['input'];
};


export type MutationUpdateEmergencyContactArgs = {
  id: Scalars['ID']['input'];
  input: EmergencyContactInput;
};


export type MutationUpdateEmployeeArgs = {
  id: Scalars['ID']['input'];
  input: UpdateEmployeeInput;
};


export type MutationUpdateEmployeeProfileArgs = {
  employeeId: Scalars['ID']['input'];
  input: MyProfileUpdateInput;
};


export type MutationUpdateGoalArgs = {
  id: Scalars['ID']['input'];
  input: PerformanceGoalUpdateInput;
};


export type MutationUpdateGoalKeyResultArgs = {
  goalId: Scalars['ID']['input'];
  input: GoalKeyResultUpdateInput;
  keyResultId: Scalars['ID']['input'];
};


export type MutationUpdateGoalProgressArgs = {
  comment?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  progress: Scalars['Int']['input'];
};


export type MutationUpdateLeaveTypeArgs = {
  id: Scalars['ID']['input'];
  input: LeaveTypeUpdateInput;
};


export type MutationUpdateLocationArgs = {
  address?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
};


export type MutationUpdateMyProfileArgs = {
  input: MyProfileUpdateInput;
};


export type MutationUpdateProjectArgs = {
  id: Scalars['ID']['input'];
  input: ProjectInput;
};


export type MutationUpdateProjectTaskArgs = {
  id: Scalars['ID']['input'];
  input: ProjectTaskInput;
};


export type MutationUpdateShiftArgs = {
  id: Scalars['ID']['input'];
  input: ShiftInput;
};


export type MutationUpdateTeamArgs = {
  departmentId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  leadId?: InputMaybe<Scalars['ID']['input']>;
  name: Scalars['String']['input'];
};


export type MutationUpsertPayrollProfileArgs = {
  employeeId: Scalars['ID']['input'];
  input: PayrollProfileInput;
};


export type MutationVerifyIdentityDocumentArgs = {
  id: Scalars['ID']['input'];
  verified: Scalars['Boolean']['input'];
};

export type MyProfileUpdateInput = {
  bloodGroup?: InputMaybe<Scalars['String']['input']>;
  currentAddress?: InputMaybe<Scalars['String']['input']>;
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  displayName?: InputMaybe<Scalars['String']['input']>;
  education?: InputMaybe<Array<EmployeeEducationInput>>;
  familyMembers?: InputMaybe<Array<EmployeeFamilyMemberInput>>;
  gender?: InputMaybe<Gender>;
  interestsAndHobbies?: InputMaybe<Scalars['String']['input']>;
  jobDetails?: InputMaybe<EmployeeJobProfileDetailsInput>;
  maritalStatus?: InputMaybe<Scalars['String']['input']>;
  middleName?: InputMaybe<Scalars['String']['input']>;
  nationality?: InputMaybe<Scalars['String']['input']>;
  permanentAddress?: InputMaybe<Scalars['String']['input']>;
  personalEmail?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  physicallyHandicapped?: InputMaybe<Scalars['Boolean']['input']>;
  previousExperience?: InputMaybe<Array<EmployeeExperienceInput>>;
  professionalSummary?: InputMaybe<Scalars['String']['input']>;
  residenceNumber?: InputMaybe<Scalars['String']['input']>;
  skills?: InputMaybe<Array<Scalars['String']['input']>>;
  totalWorkExperienceBeforeJoining?: InputMaybe<Scalars['String']['input']>;
  whatILoveAboutJob?: InputMaybe<Scalars['String']['input']>;
  workNumber?: InputMaybe<Scalars['String']['input']>;
};

export type MySalary = {
  __typename?: 'MySalary';
  currentAnnualCompensation?: Maybe<Scalars['Float']['output']>;
  payCycle: PayCycle;
  revisions: Array<SalaryRevision>;
  taxRegime: TaxRegime;
};

export type NewJoiner = {
  __typename?: 'NewJoiner';
  department: Scalars['String']['output'];
  employeeCode: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  joinedAt: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type Notification = {
  __typename?: 'Notification';
  body: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  entity: Scalars['String']['output'];
  entityId: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  link: Scalars['String']['output'];
  readAt?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  type: NotificationType;
};

export type NotificationPage = {
  __typename?: 'NotificationPage';
  items: Array<Notification>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type NotificationType =
  | 'LEAVE_APPROVED'
  | 'LEAVE_CANCELLED'
  | 'LEAVE_REJECTED'
  | 'LEAVE_REQUESTED'
  | 'OBJECTIVE_APPROVAL_REQUESTED'
  | 'OBJECTIVE_ASSIGNED'
  | 'OBJECTIVE_CHANGE_REQUESTED'
  | 'OBJECTIVE_REVIEWED'
  | 'PROJECT_ASSIGNED'
  | 'PROJECT_REMOVED'
  | 'PROJECT_ROLE_CHANGED'
  | 'REGULARIZATION_APPROVED'
  | 'REGULARIZATION_CANCELLED'
  | 'REGULARIZATION_REJECTED'
  | 'REGULARIZATION_REQUESTED'
  | 'TICKET_RAISED'
  | 'TIMESHEET_APPROVED'
  | 'TIMESHEET_REJECTED'
  | 'TIMESHEET_SUBMITTED';

export type OnLeaveToday = {
  __typename?: 'OnLeaveToday';
  employee: EmployeeRef;
  halfDay?: Maybe<HalfDayPart>;
  leaveType: Scalars['String']['output'];
};

export type OrgNode = {
  __typename?: 'OrgNode';
  children: Array<OrgNode>;
  employee: DirectoryEmployee;
  reportsCount: Scalars['Int']['output'];
};

export type OrganizationAssignmentInput = {
  businessUnitId?: InputMaybe<Scalars['ID']['input']>;
  costCentreId?: InputMaybe<Scalars['ID']['input']>;
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  designationId?: InputMaybe<Scalars['ID']['input']>;
  effectiveAt?: InputMaybe<Scalars['String']['input']>;
  employeeId: Scalars['ID']['input'];
  locationId?: InputMaybe<Scalars['ID']['input']>;
  managerId?: InputMaybe<Scalars['ID']['input']>;
  reason?: InputMaybe<Scalars['String']['input']>;
  secondaryManagerId?: InputMaybe<Scalars['ID']['input']>;
  teamId?: InputMaybe<Scalars['ID']['input']>;
};

export type OrganizationHistoryEntry = {
  __typename?: 'OrganizationHistoryEntry';
  changedBy: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  description: Scalars['String']['output'];
  effectiveAt: Scalars['String']['output'];
  employeeId: Scalars['ID']['output'];
  eventType: Scalars['String']['output'];
  field: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  newValue?: Maybe<Scalars['String']['output']>;
  oldValue?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
};

export type OrganizationStat = {
  __typename?: 'OrganizationStat';
  count: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  label: Scalars['String']['output'];
};

export type OrganizationStats = {
  __typename?: 'OrganizationStats';
  byBusinessUnit: Array<OrganizationStat>;
  byCostCentre: Array<OrganizationStat>;
  byDepartment: Array<OrganizationStat>;
  byDesignation: Array<OrganizationStat>;
  byEmploymentType: Array<OrganizationStat>;
  byLocation: Array<OrganizationStat>;
  byStatus: Array<OrganizationStat>;
  byTeam: Array<OrganizationStat>;
  totalActiveEmployees: Scalars['Int']['output'];
};

export type PastDueReason =
  | 'MISSING'
  | 'UNSUBMITTED';

export type PastDueWeek = {
  __typename?: 'PastDueWeek';
  expectedMinutes: Scalars['Int']['output'];
  loggedMinutes: Scalars['Int']['output'];
  reason: PastDueReason;
  weekEnd: Scalars['String']['output'];
  weekStart: Scalars['String']['output'];
};

export type PayCycle =
  | 'BIWEEKLY'
  | 'MONTHLY'
  | 'WEEKLY';

export type PaymentInfo = {
  __typename?: 'PaymentInfo';
  accountHolder?: Maybe<Scalars['String']['output']>;
  accountNumber?: Maybe<Scalars['String']['output']>;
  bankName?: Maybe<Scalars['String']['output']>;
  branch?: Maybe<Scalars['String']['output']>;
  ifsc?: Maybe<Scalars['String']['output']>;
  mode: PaymentMode;
};

export type PaymentMode =
  | 'BANK_TRANSFER'
  | 'CASH'
  | 'CHEQUE';

export type PayrollCycleSummary = {
  __typename?: 'PayrollCycleSummary';
  lossOfPayDays: Scalars['Float']['output'];
  month: Scalars['Int']['output'];
  periodEnd: Scalars['String']['output'];
  periodStart: Scalars['String']['output'];
  workingDays: Scalars['Float']['output'];
  year: Scalars['Int']['output'];
};

export type PayrollProfile = {
  __typename?: 'PayrollProfile';
  bankBranch?: Maybe<Scalars['String']['output']>;
  employeeId: Scalars['ID']['output'];
  esiEligible: Scalars['Boolean']['output'];
  esiNumber?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  lwfEnabled: Scalars['Boolean']['output'];
  payCycle: PayCycle;
  paymentMode: PaymentMode;
  pfAccountName?: Maybe<Scalars['String']['output']>;
  pfEnabled: Scalars['Boolean']['output'];
  pfJoinedAt?: Maybe<Scalars['String']['output']>;
  pfNumber?: Maybe<Scalars['String']['output']>;
  taxRegime: TaxRegime;
  uan?: Maybe<Scalars['String']['output']>;
};

export type PayrollProfileInput = {
  bankBranch?: InputMaybe<Scalars['String']['input']>;
  esiEligible?: InputMaybe<Scalars['Boolean']['input']>;
  esiNumber?: InputMaybe<Scalars['String']['input']>;
  lwfEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  payCycle?: InputMaybe<PayCycle>;
  paymentMode?: InputMaybe<PaymentMode>;
  pfAccountName?: InputMaybe<Scalars['String']['input']>;
  pfEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  pfJoinedAt?: InputMaybe<Scalars['String']['input']>;
  pfNumber?: InputMaybe<Scalars['String']['input']>;
  taxRegime?: InputMaybe<TaxRegime>;
  uan?: InputMaybe<Scalars['String']['input']>;
};

export type Payslip = {
  __typename?: 'Payslip';
  contributions: Array<PayslipLine>;
  details: PayslipEmployeeDetails;
  earnings: Array<PayslipLine>;
  id: Scalars['ID']['output'];
  lossOfPayDays: Scalars['Float']['output'];
  month: Scalars['Int']['output'];
  netPay: Scalars['Float']['output'];
  payableDays: Scalars['Float']['output'];
  periodEnd: Scalars['String']['output'];
  periodStart: Scalars['String']['output'];
  publishedAt: Scalars['String']['output'];
  totalContributions: Scalars['Float']['output'];
  totalEarnings: Scalars['Float']['output'];
  totalWorkingDays: Scalars['Float']['output'];
  year: Scalars['Int']['output'];
};

export type PayslipEmployeeDetails = {
  __typename?: 'PayslipEmployeeDetails';
  bankAccountMasked?: Maybe<Scalars['String']['output']>;
  bankName?: Maybe<Scalars['String']['output']>;
  companyName?: Maybe<Scalars['String']['output']>;
  dateJoined?: Maybe<Scalars['String']['output']>;
  department?: Maybe<Scalars['String']['output']>;
  designation?: Maybe<Scalars['String']['output']>;
  employeeCode?: Maybe<Scalars['String']['output']>;
  employeeName?: Maybe<Scalars['String']['output']>;
  esiNumber?: Maybe<Scalars['String']['output']>;
  ifsc?: Maybe<Scalars['String']['output']>;
  panMasked?: Maybe<Scalars['String']['output']>;
  paymentMode?: Maybe<PaymentMode>;
  pfNumber?: Maybe<Scalars['String']['output']>;
  uan?: Maybe<Scalars['String']['output']>;
};

export type PayslipLine = {
  __typename?: 'PayslipLine';
  amount: Scalars['Float']['output'];
  name: Scalars['String']['output'];
};

export type PayslipLineInput = {
  amount: Scalars['Float']['input'];
  name: Scalars['String']['input'];
};

export type PerformanceEmployee = {
  __typename?: 'PerformanceEmployee';
  departmentId: Scalars['ID']['output'];
  employeeCode: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
  managerId?: Maybe<Scalars['ID']['output']>;
};

export type PerformanceFeedback = {
  __typename?: 'PerformanceFeedback';
  category: FeedbackCategory;
  createdAt: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  message: Scalars['String']['output'];
  recipient: PerformanceEmployee;
  sender: PerformanceEmployee;
  visibility: FeedbackVisibility;
};

export type PerformanceFeedbackInput = {
  category: FeedbackCategory;
  message: Scalars['String']['input'];
  recipientId: Scalars['ID']['input'];
  visibility?: InputMaybe<FeedbackVisibility>;
};

export type PerformanceGoal = {
  __typename?: 'PerformanceGoal';
  approvalStatus: GoalApprovalStatus;
  changeRequestPending: Scalars['Boolean']['output'];
  createdAt: Scalars['String']['output'];
  deletionRequested: Scalars['Boolean']['output'];
  description?: Maybe<Scalars['String']['output']>;
  dueAt: Scalars['String']['output'];
  employee?: Maybe<PerformanceEmployee>;
  history: Array<GoalHistory>;
  id: Scalars['ID']['output'];
  keyResults: Array<GoalKeyResult>;
  priority: GoalPriority;
  progress: Scalars['Int']['output'];
  scope: GoalScope;
  startsAt: Scalars['String']['output'];
  status: PerformanceGoalStatus;
  successMetric?: Maybe<SuccessMetric>;
  target: Scalars['String']['output'];
  title: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
};

export type PerformanceGoalInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  dueAt: Scalars['String']['input'];
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  keyResults?: InputMaybe<Array<Scalars['String']['input']>>;
  priority: GoalPriority;
  scope?: InputMaybe<GoalScope>;
  startsAt: Scalars['String']['input'];
  successMetric?: InputMaybe<SuccessMetricInput>;
  target: Scalars['String']['input'];
  title: Scalars['String']['input'];
};

export type PerformanceGoalStatus =
  | 'CANCELLED'
  | 'COMPLETED'
  | 'IN_PROGRESS'
  | 'NOT_STARTED';

export type PerformanceGoalUpdateInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  dueAt?: InputMaybe<Scalars['String']['input']>;
  keyResults?: InputMaybe<Array<Scalars['String']['input']>>;
  priority?: InputMaybe<GoalPriority>;
  startsAt?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<PerformanceGoalStatus>;
  successMetric?: InputMaybe<SuccessMetricInput>;
  target?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type PfInfo = {
  __typename?: 'PfInfo';
  accountName?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  joinedAt?: Maybe<Scalars['String']['output']>;
  number?: Maybe<Scalars['String']['output']>;
  uan?: Maybe<Scalars['String']['output']>;
};

export type ProfilePhotoUpload = {
  __typename?: 'ProfilePhotoUpload';
  objectKey: Scalars['String']['output'];
  uploadUrl: Scalars['String']['output'];
};

export type Project = {
  __typename?: 'Project';
  clientName?: Maybe<Scalars['String']['output']>;
  code: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  createdBy?: Maybe<Scalars['String']['output']>;
  endsOn?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  members: Array<ProjectMember>;
  name: Scalars['String']['output'];
  startsOn?: Maybe<Scalars['String']['output']>;
  status: ProjectStatus;
  tasks: Array<ProjectTask>;
  updatedAt: Scalars['String']['output'];
  updatedBy?: Maybe<Scalars['String']['output']>;
};

export type ProjectInput = {
  clientName?: InputMaybe<Scalars['String']['input']>;
  endsOn?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  startsOn?: InputMaybe<Scalars['String']['input']>;
};

export type ProjectMember = {
  __typename?: 'ProjectMember';
  employee: EmployeeRef;
  id: Scalars['ID']['output'];
  role: ProjectRole;
};

export type ProjectPage = {
  __typename?: 'ProjectPage';
  items: Array<Project>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type ProjectRef = {
  __typename?: 'ProjectRef';
  clientName?: Maybe<Scalars['String']['output']>;
  code: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
};

export type ProjectRole =
  | 'MANAGER'
  | 'MEMBER';

export type ProjectStatus =
  | 'ACTIVE'
  | 'CLOSED'
  | 'ON_HOLD';

export type ProjectTask = {
  __typename?: 'ProjectTask';
  code: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  kind: TaskKind;
  name: Scalars['String']['output'];
};

export type ProjectTaskInput = {
  kind?: InputMaybe<TaskKind>;
  name: Scalars['String']['input'];
};

export type ProjectTime = {
  __typename?: 'ProjectTime';
  approvedMinutes: Scalars['Int']['output'];
  project: ProjectRef;
  tasks: Array<TaskTime>;
  totalMinutes: Scalars['Int']['output'];
};

export type ProjectTimesheetWeek = {
  __typename?: 'ProjectTimesheetWeek';
  billableMinutes: Scalars['Int']['output'];
  nonBillableMinutes: Scalars['Int']['output'];
  status: TimesheetStatus;
  submittedAt?: Maybe<Scalars['String']['output']>;
  tasks: Array<TaskTime>;
  totalMinutes: Scalars['Int']['output'];
  weekEnd: Scalars['String']['output'];
  weekStart: Scalars['String']['output'];
};

export type ProjectTimesheets = {
  __typename?: 'ProjectTimesheets';
  billableMinutes: Scalars['Int']['output'];
  nonBillableMinutes: Scalars['Int']['output'];
  totalMinutes: Scalars['Int']['output'];
  weeks: Array<ProjectTimesheetWeek>;
};

export type PublishPayslipInput = {
  contributions?: InputMaybe<Array<PayslipLineInput>>;
  earnings: Array<PayslipLineInput>;
  lossOfPayDays?: InputMaybe<Scalars['Float']['input']>;
  month: Scalars['Int']['input'];
  totalWorkingDays: Scalars['Float']['input'];
  year: Scalars['Int']['input'];
};

export type Query = {
  __typename?: 'Query';
  attendance: AttendancePage;
  attendanceStats: AttendanceStats;
  auditLogs: AuditLogPage;
  businessUnits: BusinessUnitPage;
  company: Company;
  costCentres: CostCentrePage;
  dashboardStats: DashboardStats;
  departments: DepartmentPage;
  designations: DesignationPage;
  directReports: DirectoryPage;
  employee?: Maybe<Employee>;
  employeeCard?: Maybe<DirectoryEmployee>;
  employeeClockStatus: EmployeeClockStatus;
  employeeDirectory: DirectoryPage;
  employeeFinance: EmployeeFinance;
  employeeLeaveBalances: Array<LeaveBalance>;
  employeeOrganizationHistory: Array<OrganizationHistoryEntry>;
  employeeTimesheet: Timesheet;
  employees: EmployeePage;
  feedback: PerformanceFeedback;
  feedbackHistory: Array<PerformanceFeedback>;
  goal: PerformanceGoal;
  goals: Array<PerformanceGoal>;
  leaveCalendar: Array<LeaveRequest>;
  leaveCalendarDays: Array<LeaveCalendarDay>;
  leaveCalendarEmployees: Array<LeaveCalendarEmployee>;
  leaveQueue: LeaveRequestPage;
  leaveRequest: LeaveRequest;
  leaveTypes: Array<LeaveType>;
  locations: LocationPage;
  me: User;
  myAllocatedProjects: Array<AllocatedProject>;
  myAttendanceLog: Array<AttendanceLogDay>;
  myAttendanceToday?: Maybe<Attendance>;
  myFinanceSummary: FinanceSummary;
  myGoals: Array<PerformanceGoal>;
  myLeaveBalances: Array<LeaveBalance>;
  myLeaveCalendarGroup: LeaveCalendarGroup;
  myLeaveGender?: Maybe<Gender>;
  myLeaveRequests: LeaveRequestList;
  myManager?: Maybe<DirectoryEmployee>;
  myPastDueTimesheets: Array<PastDueWeek>;
  myPayslipYears: Array<Scalars['Int']['output']>;
  myPayslips: Array<Payslip>;
  myProfile?: Maybe<Employee>;
  myProjectTime: Array<ProjectTime>;
  myProjectTimesheets: ProjectTimesheets;
  myRegularizationBalance: RegularizationBalance;
  myRegularizations: RegularizationPage;
  myRejectedTimesheets: RejectedTimesheetPage;
  mySalary: MySalary;
  myTimeSummary: TimeSummary;
  myTimesheet: Timesheet;
  myTimesheetActivity: Array<TimesheetActivityItem>;
  notifications: NotificationPage;
  onLeaveToday: Array<OnLeaveToday>;
  orgTree: Array<OrgNode>;
  organizationStats: OrganizationStats;
  pendingApprovalsCount: Scalars['Int']['output'];
  pendingGoalApprovals: Array<PerformanceGoal>;
  pendingGoalChangeRequests: Array<GoalChangeRequest>;
  pendingLeaveApprovals: LeaveRequestList;
  project?: Maybe<Project>;
  projects: ProjectPage;
  regularizationQueue: RegularizationPage;
  remoteToday: Array<EmployeeRef>;
  reportingChain: Array<DirectoryEmployee>;
  shifts: Array<Shift>;
  storedDocuments: Array<StoredDocument>;
  teamTimesheets: TeamTimesheetPage;
  teams: TeamPage;
  timesheetQueue: TimesheetApprovalPage;
  unreadNotificationCount: Scalars['Int']['output'];
};


export type QueryAttendanceArgs = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  from?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<AttendanceStatus>;
  to?: InputMaybe<Scalars['String']['input']>;
};


export type QueryAttendanceStatsArgs = {
  from?: InputMaybe<Scalars['String']['input']>;
  period: StatsPeriod;
  to?: InputMaybe<Scalars['String']['input']>;
};


export type QueryAuditLogsArgs = {
  entity?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
};


export type QueryBusinessUnitsArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryCostCentresArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryDepartmentsArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryDesignationsArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryDirectReportsArgs = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
};


export type QueryEmployeeArgs = {
  id: Scalars['ID']['input'];
};


export type QueryEmployeeCardArgs = {
  employeeId: Scalars['ID']['input'];
};


export type QueryEmployeeClockStatusArgs = {
  employeeId: Scalars['ID']['input'];
};


export type QueryEmployeeDirectoryArgs = {
  businessUnitId?: InputMaybe<Scalars['ID']['input']>;
  costCentreId?: InputMaybe<Scalars['ID']['input']>;
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  designationId?: InputMaybe<Scalars['ID']['input']>;
  employmentType?: InputMaybe<EmploymentType>;
  locationId?: InputMaybe<Scalars['ID']['input']>;
  managerId?: InputMaybe<Scalars['ID']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sortBy?: InputMaybe<DirectorySortField>;
  sortDir?: InputMaybe<DirectorySortDirection>;
  status?: InputMaybe<EmploymentStatus>;
  teamId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryEmployeeFinanceArgs = {
  employeeId: Scalars['ID']['input'];
};


export type QueryEmployeeLeaveBalancesArgs = {
  employeeId: Scalars['ID']['input'];
  year?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryEmployeeOrganizationHistoryArgs = {
  employeeId: Scalars['ID']['input'];
};


export type QueryEmployeeTimesheetArgs = {
  employeeId: Scalars['ID']['input'];
  weekStart: Scalars['String']['input'];
};


export type QueryEmployeesArgs = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<EmploymentStatus>;
};


export type QueryFeedbackArgs = {
  id: Scalars['ID']['input'];
};


export type QueryFeedbackHistoryArgs = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGoalArgs = {
  id: Scalars['ID']['input'];
};


export type QueryGoalsArgs = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryLeaveCalendarArgs = {
  from: Scalars['String']['input'];
  scope?: InputMaybe<LeaveCalendarScope>;
  to: Scalars['String']['input'];
};


export type QueryLeaveCalendarDaysArgs = {
  group?: InputMaybe<LeaveCalendarGroup>;
  year: Scalars['Int']['input'];
};


export type QueryLeaveCalendarEmployeesArgs = {
  search?: InputMaybe<Scalars['String']['input']>;
};


export type QueryLeaveQueueArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<LeaveStatus>;
};


export type QueryLeaveRequestArgs = {
  id: Scalars['ID']['input'];
};


export type QueryLeaveTypesArgs = {
  includeInactive?: InputMaybe<Scalars['Boolean']['input']>;
};


export type QueryLocationsArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryMyAllocatedProjectsArgs = {
  search?: InputMaybe<Scalars['String']['input']>;
};


export type QueryMyAttendanceLogArgs = {
  from: Scalars['String']['input'];
  to: Scalars['String']['input'];
};


export type QueryMyLeaveBalancesArgs = {
  year?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMyLeaveRequestsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<LeaveStatus>;
  year?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMyPayslipsArgs = {
  year?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMyProjectTimeArgs = {
  from: Scalars['String']['input'];
  to: Scalars['String']['input'];
};


export type QueryMyProjectTimesheetsArgs = {
  from: Scalars['String']['input'];
  projectId: Scalars['ID']['input'];
  to: Scalars['String']['input'];
};


export type QueryMyRegularizationsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<RegularizationStatus>;
};


export type QueryMyRejectedTimesheetsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMyTimeSummaryArgs = {
  from: Scalars['String']['input'];
  to: Scalars['String']['input'];
};


export type QueryMyTimesheetArgs = {
  weekStart: Scalars['String']['input'];
};


export type QueryMyTimesheetActivityArgs = {
  weekStart: Scalars['String']['input'];
};


export type QueryNotificationsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  unreadOnly?: InputMaybe<Scalars['Boolean']['input']>;
};


export type QueryOrgTreeArgs = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  depth?: InputMaybe<Scalars['Int']['input']>;
  locationId?: InputMaybe<Scalars['ID']['input']>;
  rootId?: InputMaybe<Scalars['ID']['input']>;
  teamId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPendingLeaveApprovalsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
};


export type QueryProjectArgs = {
  id: Scalars['ID']['input'];
};


export type QueryProjectsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<ProjectStatus>;
};


export type QueryRegularizationQueueArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<RegularizationStatus>;
};


export type QueryReportingChainArgs = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryStoredDocumentsArgs = {
  target: StoredDocumentTargetInput;
};


export type QueryTeamTimesheetsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  weekStart: Scalars['String']['input'];
};


export type QueryTeamsArgs = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
};


export type QueryTimesheetQueueArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
};

export type RegularizationBalance = {
  __typename?: 'RegularizationBalance';
  limit: Scalars['Int']['output'];
  remaining: Scalars['Int']['output'];
  used: Scalars['Int']['output'];
};

export type RegularizationEntry = {
  __typename?: 'RegularizationEntry';
  clockIn: Scalars['String']['output'];
  clockOut: Scalars['String']['output'];
};

export type RegularizationEntryInput = {
  clockIn: Scalars['String']['input'];
  clockOut: Scalars['String']['input'];
};

export type RegularizationInput = {
  date: Scalars['String']['input'];
  entries: Array<RegularizationEntryInput>;
  reason: Scalars['String']['input'];
};

export type RegularizationPage = {
  __typename?: 'RegularizationPage';
  items: Array<RegularizationRequest>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type RegularizationRequest = {
  __typename?: 'RegularizationRequest';
  clockIn: Scalars['String']['output'];
  clockOut: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  date: Scalars['String']['output'];
  employee: EmployeeRef;
  entries: Array<RegularizationEntry>;
  id: Scalars['ID']['output'];
  reason: Scalars['String']['output'];
  reviewNote?: Maybe<Scalars['String']['output']>;
  reviewedAt?: Maybe<Scalars['String']['output']>;
  reviewedBy?: Maybe<EmployeeRef>;
  status: RegularizationStatus;
};

export type RegularizationStatus =
  | 'APPROVED'
  | 'CANCELLED'
  | 'PENDING'
  | 'REJECTED';

export type RejectedTimesheet = {
  __typename?: 'RejectedTimesheet';
  entries: Array<TimesheetEntry>;
  task: TaskRef;
  totalMinutes: Scalars['Int']['output'];
  weekStart: Scalars['String']['output'];
};

export type RejectedTimesheetPage = {
  __typename?: 'RejectedTimesheetPage';
  items: Array<RejectedTimesheet>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type Role =
  | 'ADMIN'
  | 'EMPLOYEE'
  | 'HR'
  | 'MANAGER'
  | 'SUPER_ADMIN';

export type SalaryComponent = {
  __typename?: 'SalaryComponent';
  annualAmount: Scalars['Float']['output'];
  name: Scalars['String']['output'];
};

export type SalaryComponentInput = {
  annualAmount: Scalars['Float']['input'];
  name: Scalars['String']['input'];
};

export type SalaryRevision = {
  __typename?: 'SalaryRevision';
  annualAmount: Scalars['Float']['output'];
  components: Array<SalaryComponent>;
  effectiveFrom: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isCurrent: Scalars['Boolean']['output'];
};

export type SalaryRevisionInput = {
  components: Array<SalaryComponentInput>;
  effectiveFrom: Scalars['String']['input'];
};

export type SessionSource =
  | 'MANUAL'
  | 'REGULARIZATION'
  | 'REMOTE_LOGIN'
  | 'WEB';

export type Shift = {
  __typename?: 'Shift';
  breakMinutes: Scalars['Int']['output'];
  endTime: Scalars['String']['output'];
  fullDayMinutes: Scalars['Int']['output'];
  graceMinutes: Scalars['Int']['output'];
  halfDayMinutes: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  isDefault: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  startTime: Scalars['String']['output'];
};

export type ShiftInput = {
  breakMinutes?: InputMaybe<Scalars['Int']['input']>;
  endTime: Scalars['String']['input'];
  fullDayMinutes?: InputMaybe<Scalars['Int']['input']>;
  graceMinutes?: InputMaybe<Scalars['Int']['input']>;
  halfDayMinutes?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  startTime: Scalars['String']['input'];
};

export type StatsPeriod =
  | 'CUSTOM_RANGE'
  | 'LAST_30_DAYS'
  | 'LAST_MONTH'
  | 'LAST_WEEK'
  | 'THIS_MONTH';

export type StatutoryInfo = {
  __typename?: 'StatutoryInfo';
  esi: EsiInfo;
  lwf: LwfInfo;
  pf: PfInfo;
};

export type StoredDocument = {
  __typename?: 'StoredDocument';
  contentType: Scalars['String']['output'];
  createdAt: Scalars['String']['output'];
  fileName: Scalars['String']['output'];
  fileSize: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  scope: StoredDocumentScope;
};

export type StoredDocumentDownload = {
  __typename?: 'StoredDocumentDownload';
  downloadUrl: Scalars['String']['output'];
};

export type StoredDocumentScope =
  | 'BUSINESS_UNIT'
  | 'COMPANY'
  | 'DEPARTMENT'
  | 'EMPLOYEE';

export type StoredDocumentTargetInput = {
  businessUnitId?: InputMaybe<Scalars['ID']['input']>;
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  scope: StoredDocumentScope;
};

export type StoredDocumentUpload = {
  __typename?: 'StoredDocumentUpload';
  objectKey: Scalars['String']['output'];
  uploadUrl: Scalars['String']['output'];
};

export type SuccessMetric = {
  __typename?: 'SuccessMetric';
  autoUpdate: Scalars['Boolean']['output'];
  dataSource?: Maybe<GoalDataSource>;
  direction: GoalProgressDirection;
  endValue: Scalars['Float']['output'];
  metricName?: Maybe<Scalars['String']['output']>;
  progressType: GoalProgressType;
  startValue: Scalars['Float']['output'];
};

export type SuccessMetricInput = {
  autoUpdate: Scalars['Boolean']['input'];
  dataSource?: InputMaybe<GoalDataSource>;
  direction: GoalProgressDirection;
  endValue: Scalars['Float']['input'];
  metricName?: InputMaybe<Scalars['String']['input']>;
  progressType: GoalProgressType;
  startValue: Scalars['Float']['input'];
};

export type TaskKind =
  | 'BILLABLE'
  | 'LEARNING'
  | 'NON_BILLABLE';

export type TaskRef = {
  __typename?: 'TaskRef';
  code: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  kind: TaskKind;
  name: Scalars['String']['output'];
  project: ProjectRef;
};

export type TaskTime = {
  __typename?: 'TaskTime';
  minutes: Scalars['Int']['output'];
  task: TaskRef;
};

export type TaxRegime =
  | 'NEW'
  | 'OLD';

export type Team = {
  __typename?: 'Team';
  department: Department;
  employeeCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  leadId?: Maybe<Scalars['ID']['output']>;
  name: Scalars['String']['output'];
};

export type TeamPage = {
  __typename?: 'TeamPage';
  items: Array<Team>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type TeamTimesheetPage = {
  __typename?: 'TeamTimesheetPage';
  items: Array<TeamTimesheetRow>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type TeamTimesheetRow = {
  __typename?: 'TeamTimesheetRow';
  employee: EmployeeRef;
  expectedMinutes: Scalars['Int']['output'];
  loggedMinutes: Scalars['Int']['output'];
  pendingCount: Scalars['Int']['output'];
  status: TimesheetStatus;
};

export type TimeSummary = {
  __typename?: 'TimeSummary';
  totals: TimesheetTotals;
  weeks: Array<TimeSummaryWeek>;
};

export type TimeSummaryWeek = {
  __typename?: 'TimeSummaryWeek';
  billableMinutes: Scalars['Int']['output'];
  expectedMinutes: Scalars['Int']['output'];
  loggedMinutes: Scalars['Int']['output'];
  nonBillableMinutes: Scalars['Int']['output'];
  timeOffMinutes: Scalars['Int']['output'];
  weekStart: Scalars['String']['output'];
};

export type Timesheet = {
  __typename?: 'Timesheet';
  days: Array<TimesheetDay>;
  rows: Array<TimesheetRow>;
  status: TimesheetStatus;
  totals: TimesheetTotals;
  weekEnd: Scalars['String']['output'];
  weekStart: Scalars['String']['output'];
};

export type TimesheetAction =
  | 'APPROVED'
  | 'REJECTED'
  | 'SUBMITTED';

export type TimesheetActivityItem = {
  __typename?: 'TimesheetActivityItem';
  action: TimesheetAction;
  actor: EmployeeRef;
  createdAt: Scalars['String']['output'];
  days: Scalars['Int']['output'];
  note?: Maybe<Scalars['String']['output']>;
  taskCount: Scalars['Int']['output'];
};

export type TimesheetApproval = {
  __typename?: 'TimesheetApproval';
  employee: EmployeeRef;
  entries: Array<TimesheetEntry>;
  task: TaskRef;
  totalMinutes: Scalars['Int']['output'];
  weekStart: Scalars['String']['output'];
};

export type TimesheetApprovalPage = {
  __typename?: 'TimesheetApprovalPage';
  items: Array<TimesheetApproval>;
  page: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type TimesheetDay = {
  __typename?: 'TimesheetDay';
  date: Scalars['String']['output'];
  isWeeklyOff: Scalars['Boolean']['output'];
  minutes: Scalars['Int']['output'];
  timeOffMinutes: Scalars['Int']['output'];
};

export type TimesheetEntry = {
  __typename?: 'TimesheetEntry';
  comment?: Maybe<Scalars['String']['output']>;
  date: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  minutes: Scalars['Int']['output'];
  reviewNote?: Maybe<Scalars['String']['output']>;
  reviewedAt?: Maybe<Scalars['String']['output']>;
  reviewedBy?: Maybe<EmployeeRef>;
  status: EntryStatus;
};

export type TimesheetEntryInput = {
  comment?: InputMaybe<Scalars['String']['input']>;
  date: Scalars['String']['input'];
  minutes: Scalars['Int']['input'];
  taskId: Scalars['ID']['input'];
};

export type TimesheetRow = {
  __typename?: 'TimesheetRow';
  canReview: Scalars['Boolean']['output'];
  entries: Array<TimesheetEntry>;
  task: TaskRef;
};

export type TimesheetStatus =
  | 'APPROVED'
  | 'DRAFT'
  | 'EMPTY'
  | 'PARTIALLY_APPROVED'
  | 'REJECTED'
  | 'SUBMITTED';

export type TimesheetTotals = {
  __typename?: 'TimesheetTotals';
  billableMinutes: Scalars['Int']['output'];
  expectedMinutes: Scalars['Int']['output'];
  loggedMinutes: Scalars['Int']['output'];
  nonBillableMinutes: Scalars['Int']['output'];
  timeOffMinutes: Scalars['Int']['output'];
};

export type UpdateEmployeeInput = {
  businessUnitId?: InputMaybe<Scalars['ID']['input']>;
  costCentreId?: InputMaybe<Scalars['ID']['input']>;
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  designationId?: InputMaybe<Scalars['ID']['input']>;
  displayName?: InputMaybe<Scalars['String']['input']>;
  effectiveAt?: InputMaybe<Scalars['String']['input']>;
  employmentType?: InputMaybe<EmploymentType>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  gender?: InputMaybe<Gender>;
  jobDetails?: InputMaybe<EmployeeJobProfileDetailsInput>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  locationId?: InputMaybe<Scalars['ID']['input']>;
  managerId?: InputMaybe<Scalars['ID']['input']>;
  middleName?: InputMaybe<Scalars['String']['input']>;
  personalEmail?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  probationEndsAt?: InputMaybe<Scalars['String']['input']>;
  reason?: InputMaybe<Scalars['String']['input']>;
  secondaryManagerId?: InputMaybe<Scalars['ID']['input']>;
  teamId?: InputMaybe<Scalars['ID']['input']>;
};

export type User = {
  __typename?: 'User';
  email: Scalars['String']['output'];
  employee?: Maybe<EmployeeProfile>;
  id: Scalars['ID']['output'];
  role: Role;
};



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AdjustLeaveBalanceInput: AdjustLeaveBalanceInput;
  AllocatedProject: ResolverTypeWrapper<AllocatedProject>;
  Anniversary: ResolverTypeWrapper<Anniversary>;
  ApplyLeaveInput: ApplyLeaveInput;
  Arrival: ResolverTypeWrapper<Arrival>;
  Attendance: ResolverTypeWrapper<Attendance>;
  AttendanceLogDay: ResolverTypeWrapper<AttendanceLogDay>;
  AttendancePage: ResolverTypeWrapper<AttendancePage>;
  AttendanceSession: ResolverTypeWrapper<AttendanceSession>;
  AttendanceStatBlock: ResolverTypeWrapper<AttendanceStatBlock>;
  AttendanceStats: ResolverTypeWrapper<AttendanceStats>;
  AttendanceStatus: AttendanceStatus;
  AuditLog: ResolverTypeWrapper<AuditLog>;
  AuditLogPage: ResolverTypeWrapper<AuditLogPage>;
  BankAccount: ResolverTypeWrapper<BankAccount>;
  BankAccountInput: BankAccountInput;
  Birthday: ResolverTypeWrapper<Birthday>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  BusinessUnit: ResolverTypeWrapper<BusinessUnit>;
  BusinessUnitPage: ResolverTypeWrapper<BusinessUnitPage>;
  Company: ResolverTypeWrapper<Company>;
  CostCentre: ResolverTypeWrapper<CostCentre>;
  CostCentrePage: ResolverTypeWrapper<CostCentrePage>;
  CreateEmployeeInput: CreateEmployeeInput;
  DashboardStats: ResolverTypeWrapper<DashboardStats>;
  Department: ResolverTypeWrapper<Department>;
  DepartmentPage: ResolverTypeWrapper<DepartmentPage>;
  Designation: ResolverTypeWrapper<Designation>;
  DesignationPage: ResolverTypeWrapper<DesignationPage>;
  DirectoryEmployee: ResolverTypeWrapper<DirectoryEmployee>;
  DirectoryPage: ResolverTypeWrapper<DirectoryPage>;
  DirectoryPerson: ResolverTypeWrapper<DirectoryPerson>;
  DirectorySortDirection: DirectorySortDirection;
  DirectorySortField: DirectorySortField;
  EmergencyContact: ResolverTypeWrapper<EmergencyContact>;
  EmergencyContactInput: EmergencyContactInput;
  Employee: ResolverTypeWrapper<Employee>;
  EmployeeClockStatus: EmployeeClockStatus;
  EmployeeEducation: ResolverTypeWrapper<EmployeeEducation>;
  EmployeeEducationInput: EmployeeEducationInput;
  EmployeeExperience: ResolverTypeWrapper<EmployeeExperience>;
  EmployeeExperienceInput: EmployeeExperienceInput;
  EmployeeFamilyMember: ResolverTypeWrapper<EmployeeFamilyMember>;
  EmployeeFamilyMemberInput: EmployeeFamilyMemberInput;
  EmployeeFinance: ResolverTypeWrapper<EmployeeFinance>;
  EmployeeJobProfileDetails: ResolverTypeWrapper<EmployeeJobProfileDetails>;
  EmployeeJobProfileDetailsInput: EmployeeJobProfileDetailsInput;
  EmployeePage: ResolverTypeWrapper<EmployeePage>;
  EmployeeProfile: ResolverTypeWrapper<EmployeeProfile>;
  EmployeeProfileDetails: ResolverTypeWrapper<EmployeeProfileDetails>;
  EmployeeRef: ResolverTypeWrapper<EmployeeRef>;
  EmploymentStatus: EmploymentStatus;
  EmploymentType: EmploymentType;
  EntryStatus: EntryStatus;
  EsiInfo: ResolverTypeWrapper<EsiInfo>;
  FeedbackCategory: FeedbackCategory;
  FeedbackVisibility: FeedbackVisibility;
  FinanceSummary: ResolverTypeWrapper<FinanceSummary>;
  Float: ResolverTypeWrapper<Scalars['Float']['output']>;
  Gender: Gender;
  GoalApprovalDecision: GoalApprovalDecision;
  GoalApprovalStatus: GoalApprovalStatus;
  GoalChangeDecision: GoalChangeDecision;
  GoalChangeRequest: ResolverTypeWrapper<GoalChangeRequest>;
  GoalChangeType: GoalChangeType;
  GoalDataSource: GoalDataSource;
  GoalHistory: ResolverTypeWrapper<GoalHistory>;
  GoalKeyResult: ResolverTypeWrapper<GoalKeyResult>;
  GoalKeyResultCreateInput: GoalKeyResultCreateInput;
  GoalKeyResultDetails: ResolverTypeWrapper<GoalKeyResultDetails>;
  GoalKeyResultUpdateInput: GoalKeyResultUpdateInput;
  GoalPriority: GoalPriority;
  GoalProgressDirection: GoalProgressDirection;
  GoalProgressType: GoalProgressType;
  GoalScope: GoalScope;
  HalfDayPart: HalfDayPart;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  IdentityDocument: ResolverTypeWrapper<IdentityDocument>;
  IdentityDocumentDownload: ResolverTypeWrapper<IdentityDocumentDownload>;
  IdentityDocumentFile: ResolverTypeWrapper<IdentityDocumentFile>;
  IdentityDocumentInput: IdentityDocumentInput;
  IdentityDocumentType: IdentityDocumentType;
  IdentityDocumentUpload: ResolverTypeWrapper<IdentityDocumentUpload>;
  IdentitySlot: IdentitySlot;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  LeaveAccrual: LeaveAccrual;
  LeaveBalance: ResolverTypeWrapper<LeaveBalance>;
  LeaveCalendarDay: ResolverTypeWrapper<LeaveCalendarDay>;
  LeaveCalendarDayInput: LeaveCalendarDayInput;
  LeaveCalendarEmployee: ResolverTypeWrapper<LeaveCalendarEmployee>;
  LeaveCalendarGroup: LeaveCalendarGroup;
  LeaveCalendarScope: LeaveCalendarScope;
  LeaveDecision: LeaveDecision;
  LeaveEmployee: ResolverTypeWrapper<LeaveEmployee>;
  LeaveRequest: ResolverTypeWrapper<LeaveRequest>;
  LeaveRequestList: ResolverTypeWrapper<LeaveRequestList>;
  LeaveRequestPage: ResolverTypeWrapper<LeaveRequestPage>;
  LeaveStatus: LeaveStatus;
  LeaveType: ResolverTypeWrapper<LeaveType>;
  LeaveTypeInput: LeaveTypeInput;
  LeaveTypeUpdateInput: LeaveTypeUpdateInput;
  Location: ResolverTypeWrapper<Location>;
  LocationPage: ResolverTypeWrapper<LocationPage>;
  LogDayKind: LogDayKind;
  LogLeave: ResolverTypeWrapper<LogLeave>;
  LwfInfo: ResolverTypeWrapper<LwfInfo>;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  MyProfileUpdateInput: MyProfileUpdateInput;
  MySalary: ResolverTypeWrapper<MySalary>;
  NewJoiner: ResolverTypeWrapper<NewJoiner>;
  Notification: ResolverTypeWrapper<Notification>;
  NotificationPage: ResolverTypeWrapper<NotificationPage>;
  NotificationType: NotificationType;
  OnLeaveToday: ResolverTypeWrapper<OnLeaveToday>;
  OrgNode: ResolverTypeWrapper<OrgNode>;
  OrganizationAssignmentInput: OrganizationAssignmentInput;
  OrganizationHistoryEntry: ResolverTypeWrapper<OrganizationHistoryEntry>;
  OrganizationStat: ResolverTypeWrapper<OrganizationStat>;
  OrganizationStats: ResolverTypeWrapper<OrganizationStats>;
  PastDueReason: PastDueReason;
  PastDueWeek: ResolverTypeWrapper<PastDueWeek>;
  PayCycle: PayCycle;
  PaymentInfo: ResolverTypeWrapper<PaymentInfo>;
  PaymentMode: PaymentMode;
  PayrollCycleSummary: ResolverTypeWrapper<PayrollCycleSummary>;
  PayrollProfile: ResolverTypeWrapper<PayrollProfile>;
  PayrollProfileInput: PayrollProfileInput;
  Payslip: ResolverTypeWrapper<Payslip>;
  PayslipEmployeeDetails: ResolverTypeWrapper<PayslipEmployeeDetails>;
  PayslipLine: ResolverTypeWrapper<PayslipLine>;
  PayslipLineInput: PayslipLineInput;
  PerformanceEmployee: ResolverTypeWrapper<PerformanceEmployee>;
  PerformanceFeedback: ResolverTypeWrapper<PerformanceFeedback>;
  PerformanceFeedbackInput: PerformanceFeedbackInput;
  PerformanceGoal: ResolverTypeWrapper<PerformanceGoal>;
  PerformanceGoalInput: PerformanceGoalInput;
  PerformanceGoalStatus: PerformanceGoalStatus;
  PerformanceGoalUpdateInput: PerformanceGoalUpdateInput;
  PfInfo: ResolverTypeWrapper<PfInfo>;
  ProfilePhotoUpload: ResolverTypeWrapper<ProfilePhotoUpload>;
  Project: ResolverTypeWrapper<Project>;
  ProjectInput: ProjectInput;
  ProjectMember: ResolverTypeWrapper<ProjectMember>;
  ProjectPage: ResolverTypeWrapper<ProjectPage>;
  ProjectRef: ResolverTypeWrapper<ProjectRef>;
  ProjectRole: ProjectRole;
  ProjectStatus: ProjectStatus;
  ProjectTask: ResolverTypeWrapper<ProjectTask>;
  ProjectTaskInput: ProjectTaskInput;
  ProjectTime: ResolverTypeWrapper<ProjectTime>;
  ProjectTimesheetWeek: ResolverTypeWrapper<ProjectTimesheetWeek>;
  ProjectTimesheets: ResolverTypeWrapper<ProjectTimesheets>;
  PublishPayslipInput: PublishPayslipInput;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  RegularizationBalance: ResolverTypeWrapper<RegularizationBalance>;
  RegularizationEntry: ResolverTypeWrapper<RegularizationEntry>;
  RegularizationEntryInput: RegularizationEntryInput;
  RegularizationInput: RegularizationInput;
  RegularizationPage: ResolverTypeWrapper<RegularizationPage>;
  RegularizationRequest: ResolverTypeWrapper<RegularizationRequest>;
  RegularizationStatus: RegularizationStatus;
  RejectedTimesheet: ResolverTypeWrapper<RejectedTimesheet>;
  RejectedTimesheetPage: ResolverTypeWrapper<RejectedTimesheetPage>;
  Role: Role;
  SalaryComponent: ResolverTypeWrapper<SalaryComponent>;
  SalaryComponentInput: SalaryComponentInput;
  SalaryRevision: ResolverTypeWrapper<SalaryRevision>;
  SalaryRevisionInput: SalaryRevisionInput;
  SessionSource: SessionSource;
  Shift: ResolverTypeWrapper<Shift>;
  ShiftInput: ShiftInput;
  StatsPeriod: StatsPeriod;
  StatutoryInfo: ResolverTypeWrapper<StatutoryInfo>;
  StoredDocument: ResolverTypeWrapper<StoredDocument>;
  StoredDocumentDownload: ResolverTypeWrapper<StoredDocumentDownload>;
  StoredDocumentScope: StoredDocumentScope;
  StoredDocumentTargetInput: StoredDocumentTargetInput;
  StoredDocumentUpload: ResolverTypeWrapper<StoredDocumentUpload>;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  SuccessMetric: ResolverTypeWrapper<SuccessMetric>;
  SuccessMetricInput: SuccessMetricInput;
  TaskKind: TaskKind;
  TaskRef: ResolverTypeWrapper<TaskRef>;
  TaskTime: ResolverTypeWrapper<TaskTime>;
  TaxRegime: TaxRegime;
  Team: ResolverTypeWrapper<Team>;
  TeamPage: ResolverTypeWrapper<TeamPage>;
  TeamTimesheetPage: ResolverTypeWrapper<TeamTimesheetPage>;
  TeamTimesheetRow: ResolverTypeWrapper<TeamTimesheetRow>;
  TimeSummary: ResolverTypeWrapper<TimeSummary>;
  TimeSummaryWeek: ResolverTypeWrapper<TimeSummaryWeek>;
  Timesheet: ResolverTypeWrapper<Timesheet>;
  TimesheetAction: TimesheetAction;
  TimesheetActivityItem: ResolverTypeWrapper<TimesheetActivityItem>;
  TimesheetApproval: ResolverTypeWrapper<TimesheetApproval>;
  TimesheetApprovalPage: ResolverTypeWrapper<TimesheetApprovalPage>;
  TimesheetDay: ResolverTypeWrapper<TimesheetDay>;
  TimesheetEntry: ResolverTypeWrapper<TimesheetEntry>;
  TimesheetEntryInput: TimesheetEntryInput;
  TimesheetRow: ResolverTypeWrapper<TimesheetRow>;
  TimesheetStatus: TimesheetStatus;
  TimesheetTotals: ResolverTypeWrapper<TimesheetTotals>;
  UpdateEmployeeInput: UpdateEmployeeInput;
  User: ResolverTypeWrapper<User>;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AdjustLeaveBalanceInput: AdjustLeaveBalanceInput;
  AllocatedProject: AllocatedProject;
  Anniversary: Anniversary;
  ApplyLeaveInput: ApplyLeaveInput;
  Arrival: Arrival;
  Attendance: Attendance;
  AttendanceLogDay: AttendanceLogDay;
  AttendancePage: AttendancePage;
  AttendanceSession: AttendanceSession;
  AttendanceStatBlock: AttendanceStatBlock;
  AttendanceStats: AttendanceStats;
  AuditLog: AuditLog;
  AuditLogPage: AuditLogPage;
  BankAccount: BankAccount;
  BankAccountInput: BankAccountInput;
  Birthday: Birthday;
  Boolean: Scalars['Boolean']['output'];
  BusinessUnit: BusinessUnit;
  BusinessUnitPage: BusinessUnitPage;
  Company: Company;
  CostCentre: CostCentre;
  CostCentrePage: CostCentrePage;
  CreateEmployeeInput: CreateEmployeeInput;
  DashboardStats: DashboardStats;
  Department: Department;
  DepartmentPage: DepartmentPage;
  Designation: Designation;
  DesignationPage: DesignationPage;
  DirectoryEmployee: DirectoryEmployee;
  DirectoryPage: DirectoryPage;
  DirectoryPerson: DirectoryPerson;
  EmergencyContact: EmergencyContact;
  EmergencyContactInput: EmergencyContactInput;
  Employee: Employee;
  EmployeeEducation: EmployeeEducation;
  EmployeeEducationInput: EmployeeEducationInput;
  EmployeeExperience: EmployeeExperience;
  EmployeeExperienceInput: EmployeeExperienceInput;
  EmployeeFamilyMember: EmployeeFamilyMember;
  EmployeeFamilyMemberInput: EmployeeFamilyMemberInput;
  EmployeeFinance: EmployeeFinance;
  EmployeeJobProfileDetails: EmployeeJobProfileDetails;
  EmployeeJobProfileDetailsInput: EmployeeJobProfileDetailsInput;
  EmployeePage: EmployeePage;
  EmployeeProfile: EmployeeProfile;
  EmployeeProfileDetails: EmployeeProfileDetails;
  EmployeeRef: EmployeeRef;
  EsiInfo: EsiInfo;
  FinanceSummary: FinanceSummary;
  Float: Scalars['Float']['output'];
  GoalChangeRequest: GoalChangeRequest;
  GoalHistory: GoalHistory;
  GoalKeyResult: GoalKeyResult;
  GoalKeyResultCreateInput: GoalKeyResultCreateInput;
  GoalKeyResultDetails: GoalKeyResultDetails;
  GoalKeyResultUpdateInput: GoalKeyResultUpdateInput;
  ID: Scalars['ID']['output'];
  IdentityDocument: IdentityDocument;
  IdentityDocumentDownload: IdentityDocumentDownload;
  IdentityDocumentFile: IdentityDocumentFile;
  IdentityDocumentInput: IdentityDocumentInput;
  IdentityDocumentUpload: IdentityDocumentUpload;
  Int: Scalars['Int']['output'];
  LeaveBalance: LeaveBalance;
  LeaveCalendarDay: LeaveCalendarDay;
  LeaveCalendarDayInput: LeaveCalendarDayInput;
  LeaveCalendarEmployee: LeaveCalendarEmployee;
  LeaveEmployee: LeaveEmployee;
  LeaveRequest: LeaveRequest;
  LeaveRequestList: LeaveRequestList;
  LeaveRequestPage: LeaveRequestPage;
  LeaveType: LeaveType;
  LeaveTypeInput: LeaveTypeInput;
  LeaveTypeUpdateInput: LeaveTypeUpdateInput;
  Location: Location;
  LocationPage: LocationPage;
  LogLeave: LogLeave;
  LwfInfo: LwfInfo;
  Mutation: Record<PropertyKey, never>;
  MyProfileUpdateInput: MyProfileUpdateInput;
  MySalary: MySalary;
  NewJoiner: NewJoiner;
  Notification: Notification;
  NotificationPage: NotificationPage;
  OnLeaveToday: OnLeaveToday;
  OrgNode: OrgNode;
  OrganizationAssignmentInput: OrganizationAssignmentInput;
  OrganizationHistoryEntry: OrganizationHistoryEntry;
  OrganizationStat: OrganizationStat;
  OrganizationStats: OrganizationStats;
  PastDueWeek: PastDueWeek;
  PaymentInfo: PaymentInfo;
  PayrollCycleSummary: PayrollCycleSummary;
  PayrollProfile: PayrollProfile;
  PayrollProfileInput: PayrollProfileInput;
  Payslip: Payslip;
  PayslipEmployeeDetails: PayslipEmployeeDetails;
  PayslipLine: PayslipLine;
  PayslipLineInput: PayslipLineInput;
  PerformanceEmployee: PerformanceEmployee;
  PerformanceFeedback: PerformanceFeedback;
  PerformanceFeedbackInput: PerformanceFeedbackInput;
  PerformanceGoal: PerformanceGoal;
  PerformanceGoalInput: PerformanceGoalInput;
  PerformanceGoalUpdateInput: PerformanceGoalUpdateInput;
  PfInfo: PfInfo;
  ProfilePhotoUpload: ProfilePhotoUpload;
  Project: Project;
  ProjectInput: ProjectInput;
  ProjectMember: ProjectMember;
  ProjectPage: ProjectPage;
  ProjectRef: ProjectRef;
  ProjectTask: ProjectTask;
  ProjectTaskInput: ProjectTaskInput;
  ProjectTime: ProjectTime;
  ProjectTimesheetWeek: ProjectTimesheetWeek;
  ProjectTimesheets: ProjectTimesheets;
  PublishPayslipInput: PublishPayslipInput;
  Query: Record<PropertyKey, never>;
  RegularizationBalance: RegularizationBalance;
  RegularizationEntry: RegularizationEntry;
  RegularizationEntryInput: RegularizationEntryInput;
  RegularizationInput: RegularizationInput;
  RegularizationPage: RegularizationPage;
  RegularizationRequest: RegularizationRequest;
  RejectedTimesheet: RejectedTimesheet;
  RejectedTimesheetPage: RejectedTimesheetPage;
  SalaryComponent: SalaryComponent;
  SalaryComponentInput: SalaryComponentInput;
  SalaryRevision: SalaryRevision;
  SalaryRevisionInput: SalaryRevisionInput;
  Shift: Shift;
  ShiftInput: ShiftInput;
  StatutoryInfo: StatutoryInfo;
  StoredDocument: StoredDocument;
  StoredDocumentDownload: StoredDocumentDownload;
  StoredDocumentTargetInput: StoredDocumentTargetInput;
  StoredDocumentUpload: StoredDocumentUpload;
  String: Scalars['String']['output'];
  SuccessMetric: SuccessMetric;
  SuccessMetricInput: SuccessMetricInput;
  TaskRef: TaskRef;
  TaskTime: TaskTime;
  Team: Team;
  TeamPage: TeamPage;
  TeamTimesheetPage: TeamTimesheetPage;
  TeamTimesheetRow: TeamTimesheetRow;
  TimeSummary: TimeSummary;
  TimeSummaryWeek: TimeSummaryWeek;
  Timesheet: Timesheet;
  TimesheetActivityItem: TimesheetActivityItem;
  TimesheetApproval: TimesheetApproval;
  TimesheetApprovalPage: TimesheetApprovalPage;
  TimesheetDay: TimesheetDay;
  TimesheetEntry: TimesheetEntry;
  TimesheetEntryInput: TimesheetEntryInput;
  TimesheetRow: TimesheetRow;
  TimesheetTotals: TimesheetTotals;
  UpdateEmployeeInput: UpdateEmployeeInput;
  User: User;
};

export type AllocatedProjectResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AllocatedProject'] = ResolversParentTypes['AllocatedProject']> = {
  clientName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  endsOn?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  managers?: Resolver<Array<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['ProjectRole'], ParentType, ContextType>;
  startsOn?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ProjectStatus'], ParentType, ContextType>;
  tasks?: Resolver<Array<ResolversTypes['ProjectTask']>, ParentType, ContextType>;
};

export type AnniversaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Anniversary'] = ResolversParentTypes['Anniversary']> = {
  day?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  month?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  years?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type ArrivalResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Arrival'] = ResolversParentTypes['Arrival']> = {
  lateSeconds?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  onTime?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type AttendanceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Attendance'] = ResolversParentTypes['Attendance']> = {
  arrival?: Resolver<Maybe<ResolversTypes['Arrival']>, ParentType, ContextType>;
  breakMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  effectiveMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  grossMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  openSince?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sessions?: Resolver<Array<ResolversTypes['AttendanceSession']>, ParentType, ContextType>;
  shift?: Resolver<Maybe<ResolversTypes['Shift']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AttendanceStatus'], ParentType, ContextType>;
  workMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AttendanceLogDayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceLogDay'] = ResolversParentTypes['AttendanceLogDay']> = {
  attendance?: Resolver<Maybe<ResolversTypes['Attendance']>, ParentType, ContextType>;
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['LogDayKind'], ParentType, ContextType>;
  leave?: Resolver<Maybe<ResolversTypes['LogLeave']>, ParentType, ContextType>;
  regularizationStatus?: Resolver<Maybe<ResolversTypes['RegularizationStatus']>, ParentType, ContextType>;
};

export type AttendancePageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendancePage'] = ResolversParentTypes['AttendancePage']> = {
  items?: Resolver<Array<ResolversTypes['Attendance']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AttendanceSessionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceSession'] = ResolversParentTypes['AttendanceSession']> = {
  clockIn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  clockOut?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  source?: Resolver<ResolversTypes['SessionSource'], ParentType, ContextType>;
};

export type AttendanceStatBlockResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceStatBlock'] = ResolversParentTypes['AttendanceStatBlock']> = {
  avgMinutesPerDay?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  onTimePercent?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AttendanceStatsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceStats'] = ResolversParentTypes['AttendanceStats']> = {
  me?: Resolver<ResolversTypes['AttendanceStatBlock'], ParentType, ContextType>;
  team?: Resolver<ResolversTypes['AttendanceStatBlock'], ParentType, ContextType>;
};

export type AuditLogResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AuditLog'] = ResolversParentTypes['AuditLog']> = {
  action?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  actorEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  changes?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  entity?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  entityId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type AuditLogPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AuditLogPage'] = ResolversParentTypes['AuditLogPage']> = {
  items?: Resolver<Array<ResolversTypes['AuditLog']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type BankAccountResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['BankAccount'] = ResolversParentTypes['BankAccount']> = {
  accountHolder?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  accountLast4?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  accountNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  bankName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  ifsc?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type BirthdayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Birthday'] = ResolversParentTypes['Birthday']> = {
  day?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  month?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type BusinessUnitResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['BusinessUnit'] = ResolversParentTypes['BusinessUnit']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type BusinessUnitPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['BusinessUnitPage'] = ResolversParentTypes['BusinessUnitPage']> = {
  items?: Resolver<Array<ResolversTypes['BusinessUnit']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type CompanyResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Company'] = ResolversParentTypes['Company']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  legalName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type CostCentreResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CostCentre'] = ResolversParentTypes['CostCentre']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type CostCentrePageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['CostCentrePage'] = ResolversParentTypes['CostCentrePage']> = {
  items?: Resolver<Array<ResolversTypes['CostCentre']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type DashboardStatsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DashboardStats'] = ResolversParentTypes['DashboardStats']> = {
  activeEmployees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  exitedEmployees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  newJoiners?: Resolver<Array<ResolversTypes['NewJoiner']>, ParentType, ContextType>;
  onLeaveToday?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  onNoticeEmployees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingApprovals?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  presentToday?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  today?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalEmployees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  upcomingAnniversaries?: Resolver<Array<ResolversTypes['Anniversary']>, ParentType, ContextType>;
  upcomingBirthdays?: Resolver<Array<ResolversTypes['Birthday']>, ParentType, ContextType>;
};

export type DepartmentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Department'] = ResolversParentTypes['Department']> = {
  children?: Resolver<Array<ResolversTypes['Department']>, ParentType, ContextType>;
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  headId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  parentId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
};

export type DepartmentPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DepartmentPage'] = ResolversParentTypes['DepartmentPage']> = {
  items?: Resolver<Array<ResolversTypes['Department']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type DesignationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Designation'] = ResolversParentTypes['Designation']> = {
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  grade?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  level?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type DesignationPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DesignationPage'] = ResolversParentTypes['DesignationPage']> = {
  items?: Resolver<Array<ResolversTypes['Designation']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type DirectoryEmployeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DirectoryEmployee'] = ResolversParentTypes['DirectoryEmployee']> = {
  businessUnit?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  costCentre?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  department?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  designation?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employmentType?: Resolver<ResolversTypes['EmploymentType'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fullName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  joinedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  location?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  manager?: Resolver<Maybe<ResolversTypes['DirectoryPerson']>, ParentType, ContextType>;
  phone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  profilePhotoUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reportsCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  secondaryManager?: Resolver<Maybe<ResolversTypes['DirectoryPerson']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['EmploymentStatus'], ParentType, ContextType>;
  team?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  workEmail?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type DirectoryPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DirectoryPage'] = ResolversParentTypes['DirectoryPage']> = {
  items?: Resolver<Array<ResolversTypes['DirectoryEmployee']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type DirectoryPersonResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DirectoryPerson'] = ResolversParentTypes['DirectoryPerson']> = {
  designation?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fullName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EmergencyContactResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmergencyContact'] = ResolversParentTypes['EmergencyContact']> = {
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isPrimary?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  phone?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  relationship?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EmployeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Employee'] = ResolversParentTypes['Employee']> = {
  bankAccount?: Resolver<Maybe<ResolversTypes['BankAccount']>, ParentType, ContextType>;
  businessUnit?: Resolver<Maybe<ResolversTypes['BusinessUnit']>, ParentType, ContextType>;
  costCentre?: Resolver<Maybe<ResolversTypes['CostCentre']>, ParentType, ContextType>;
  dateOfBirth?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  department?: Resolver<ResolversTypes['Department'], ParentType, ContextType>;
  designation?: Resolver<ResolversTypes['Designation'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  emergencyContacts?: Resolver<Array<ResolversTypes['EmergencyContact']>, ParentType, ContextType>;
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employmentType?: Resolver<Maybe<ResolversTypes['EmploymentType']>, ParentType, ContextType>;
  exitedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  gender?: Resolver<Maybe<ResolversTypes['Gender']>, ParentType, ContextType>;
  hasOwnProfilePhoto?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  identityDocuments?: Resolver<Array<ResolversTypes['IdentityDocument']>, ParentType, ContextType>;
  joinedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  location?: Resolver<ResolversTypes['Location'], ParentType, ContextType>;
  manager?: Resolver<Maybe<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  payrollProfile?: Resolver<Maybe<ResolversTypes['PayrollProfile']>, ParentType, ContextType>;
  personalEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  phone?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  probationEndsAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  profileDetails?: Resolver<ResolversTypes['EmployeeProfileDetails'], ParentType, ContextType>;
  profilePhotoUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  secondLevelManager?: Resolver<Maybe<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  secondaryManager?: Resolver<Maybe<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['EmploymentStatus'], ParentType, ContextType>;
  team?: Resolver<Maybe<ResolversTypes['Team']>, ParentType, ContextType>;
};

export type EmployeeEducationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeEducation'] = ResolversParentTypes['EmployeeEducation']> = {
  branch?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  completedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  degree?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  grade?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  institution?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  location?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  qualification?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type EmployeeExperienceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeExperience'] = ResolversParentTypes['EmployeeExperience']> = {
  companyName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  endDate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  jobTitle?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  startDate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  totalTenure?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type EmployeeFamilyMemberResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeFamilyMember'] = ResolversParentTypes['EmployeeFamilyMember']> = {
  contactNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dateOfBirth?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  relation?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EmployeeFinanceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeFinance'] = ResolversParentTypes['EmployeeFinance']> = {
  identityDocuments?: Resolver<Array<ResolversTypes['IdentityDocument']>, ParentType, ContextType>;
  payrollProfile?: Resolver<Maybe<ResolversTypes['PayrollProfile']>, ParentType, ContextType>;
  payslips?: Resolver<Array<ResolversTypes['Payslip']>, ParentType, ContextType>;
  revisions?: Resolver<Array<ResolversTypes['SalaryRevision']>, ParentType, ContextType>;
};

export type EmployeeJobProfileDetailsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeJobProfileDetails'] = ResolversParentTypes['EmployeeJobProfileDetails']> = {
  airTicketPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  attendanceNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  attendancePenalizationPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  attendanceTimeTrackingPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  band?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  contractStatus?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  expensePolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  grade?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  hiringType?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  holidayCalendar?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  joiningEntity?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  leavePlan?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  loanPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  noticePeriod?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  overtime?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  payBand?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  payGrade?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  payrollTimeSource?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  secondaryJobTitle?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  shift?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  shiftAllowancePolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  shiftWeeklyOffRule?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  timeType?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  timesheetPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  weeklyOffPolicy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  workerType?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type EmployeePageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeePage'] = ResolversParentTypes['EmployeePage']> = {
  items?: Resolver<Array<ResolversTypes['Employee']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type EmployeeProfileResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeProfile'] = ResolversParentTypes['EmployeeProfile']> = {
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fullName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  profilePhotoUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type EmployeeProfileDetailsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeProfileDetails'] = ResolversParentTypes['EmployeeProfileDetails']> = {
  bloodGroup?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  currentAddress?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  displayName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  education?: Resolver<Array<ResolversTypes['EmployeeEducation']>, ParentType, ContextType>;
  familyMembers?: Resolver<Array<ResolversTypes['EmployeeFamilyMember']>, ParentType, ContextType>;
  interestsAndHobbies?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  jobDetails?: Resolver<ResolversTypes['EmployeeJobProfileDetails'], ParentType, ContextType>;
  maritalStatus?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  middleName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  nationality?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  permanentAddress?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  physicallyHandicapped?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  previousExperience?: Resolver<Array<ResolversTypes['EmployeeExperience']>, ParentType, ContextType>;
  professionalSummary?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  residenceNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  skills?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  totalWorkExperienceBeforeJoining?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  whatILoveAboutJob?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  workNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type EmployeeRefResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EmployeeRef'] = ResolversParentTypes['EmployeeRef']> = {
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type EsiInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['EsiInfo'] = ResolversParentTypes['EsiInfo']> = {
  eligible?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  number?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type FinanceSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FinanceSummary'] = ResolversParentTypes['FinanceSummary']> = {
  identityDocuments?: Resolver<Array<ResolversTypes['IdentityDocument']>, ParentType, ContextType>;
  lastPayrollCycle?: Resolver<Maybe<ResolversTypes['PayrollCycleSummary']>, ParentType, ContextType>;
  payment?: Resolver<ResolversTypes['PaymentInfo'], ParentType, ContextType>;
  statutory?: Resolver<ResolversTypes['StatutoryInfo'], ParentType, ContextType>;
};

export type GoalChangeRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GoalChangeRequest'] = ResolversParentTypes['GoalChangeRequest']> = {
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  goal?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  keyResultId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  keyResultName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  requestedChanges?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  requester?: Resolver<Maybe<ResolversTypes['PerformanceEmployee']>, ParentType, ContextType>;
  type?: Resolver<ResolversTypes['GoalChangeType'], ParentType, ContextType>;
};

export type GoalHistoryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GoalHistory'] = ResolversParentTypes['GoalHistory']> = {
  actor?: Resolver<Maybe<ResolversTypes['PerformanceEmployee']>, ParentType, ContextType>;
  comment?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  progress?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['PerformanceGoalStatus'], ParentType, ContextType>;
};

export type GoalKeyResultResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GoalKeyResult'] = ResolversParentTypes['GoalKeyResult']> = {
  completed?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  details?: Resolver<ResolversTypes['GoalKeyResultDetails'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  position?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type GoalKeyResultDetailsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GoalKeyResultDetails'] = ResolversParentTypes['GoalKeyResultDetails']> = {
  deletionRequested?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dueAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employee?: Resolver<Maybe<ResolversTypes['PerformanceEmployee']>, ParentType, ContextType>;
  priority?: Resolver<ResolversTypes['GoalPriority'], ParentType, ContextType>;
  progress?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['GoalScope'], ParentType, ContextType>;
  startsAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  successMetric?: Resolver<Maybe<ResolversTypes['SuccessMetric']>, ParentType, ContextType>;
};

export type IdentityDocumentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocument'] = ResolversParentTypes['IdentityDocument']> = {
  address?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dateOfBirth?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  enrollmentNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  fileCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  files?: Resolver<Array<ResolversTypes['IdentityDocumentFile']>, ParentType, ContextType>;
  fullNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  gender?: Resolver<Maybe<ResolversTypes['Gender']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  maskedNumber?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  nameOnDocument?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  number?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  numberLast4?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  parentName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  slot?: Resolver<ResolversTypes['IdentitySlot'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['IdentityDocumentType'], ParentType, ContextType>;
  verified?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  verifiedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type IdentityDocumentDownloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocumentDownload'] = ResolversParentTypes['IdentityDocumentDownload']> = {
  downloadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type IdentityDocumentFileResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocumentFile'] = ResolversParentTypes['IdentityDocumentFile']> = {
  contentType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fileName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fileSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
};

export type IdentityDocumentUploadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['IdentityDocumentUpload'] = ResolversParentTypes['IdentityDocumentUpload']> = {
  objectKey?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  uploadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LeaveBalanceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveBalance'] = ResolversParentTypes['LeaveBalance']> = {
  accruedSoFar?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  allocated?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  annualQuota?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  available?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  carriedOver?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  leaveType?: Resolver<ResolversTypes['LeaveType'], ParentType, ContextType>;
  pending?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  used?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  year?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type LeaveCalendarDayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveCalendarDay'] = ResolversParentTypes['LeaveCalendarDay']> = {
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  group?: Resolver<ResolversTypes['LeaveCalendarGroup'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  year?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type LeaveCalendarEmployeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveCalendarEmployee'] = ResolversParentTypes['LeaveCalendarEmployee']> = {
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  group?: Resolver<ResolversTypes['LeaveCalendarGroup'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LeaveEmployeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveEmployee'] = ResolversParentTypes['LeaveEmployee']> = {
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LeaveRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveRequest'] = ResolversParentTypes['LeaveRequest']> = {
  cancelReason?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  cancelledAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  days?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  employee?: Resolver<ResolversTypes['LeaveEmployee'], ParentType, ContextType>;
  fromDate?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  halfDay?: Resolver<Maybe<ResolversTypes['HalfDayPart']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  leaveType?: Resolver<ResolversTypes['LeaveType'], ParentType, ContextType>;
  reason?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  reviewNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedBy?: Resolver<Maybe<ResolversTypes['LeaveEmployee']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['LeaveStatus'], ParentType, ContextType>;
  toDate?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LeaveRequestListResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveRequestList'] = ResolversParentTypes['LeaveRequestList']> = {
  items?: Resolver<Array<ResolversTypes['LeaveRequest']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type LeaveRequestPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveRequestPage'] = ResolversParentTypes['LeaveRequestPage']> = {
  items?: Resolver<Array<ResolversTypes['LeaveRequest']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type LeaveTypeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LeaveType'] = ResolversParentTypes['LeaveType']> = {
  accrual?: Resolver<ResolversTypes['LeaveAccrual'], ParentType, ContextType>;
  allowHalfDay?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  annualQuota?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  applicableGender?: Resolver<Maybe<ResolversTypes['Gender']>, ParentType, ContextType>;
  backdatedLimitDays?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  carryForward?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isPaid?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isUnlimited?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  maxCarryForward?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  maxConsecutiveDays?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  minNoticeDays?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LocationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Location'] = ResolversParentTypes['Location']> = {
  address?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  city?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  country?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LocationPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LocationPage'] = ResolversParentTypes['LocationPage']> = {
  items?: Resolver<Array<ResolversTypes['Location']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type LogLeaveResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LogLeave'] = ResolversParentTypes['LogLeave']> = {
  halfDay?: Resolver<Maybe<ResolversTypes['HalfDayPart']>, ParentType, ContextType>;
  leaveType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type LwfInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LwfInfo'] = ResolversParentTypes['LwfInfo']> = {
  enabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  addEmergencyContact?: Resolver<ResolversTypes['EmergencyContact'], ParentType, ContextType, RequireFields<MutationAddEmergencyContactArgs, 'employeeId' | 'input'>>;
  addGoalKeyResult?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationAddGoalKeyResultArgs, 'goalId' | 'input'>>;
  addSalaryRevision?: Resolver<ResolversTypes['SalaryRevision'], ParentType, ContextType, RequireFields<MutationAddSalaryRevisionArgs, 'employeeId' | 'input'>>;
  adjustLeaveBalance?: Resolver<ResolversTypes['LeaveBalance'], ParentType, ContextType, RequireFields<MutationAdjustLeaveBalanceArgs, 'input'>>;
  allocateLeaveBalances?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationAllocateLeaveBalancesArgs, 'year'>>;
  applyLeave?: Resolver<ResolversTypes['LeaveRequest'], ParentType, ContextType, RequireFields<MutationApplyLeaveArgs, 'input'>>;
  assignEmployeeOrganization?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationAssignEmployeeOrganizationArgs, 'input'>>;
  assignShift?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationAssignShiftArgs, 'employeeId'>>;
  bulkAssignEmployeeOrganization?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationBulkAssignEmployeeOrganizationArgs, 'inputs'>>;
  cancelLeave?: Resolver<ResolversTypes['LeaveRequest'], ParentType, ContextType, RequireFields<MutationCancelLeaveArgs, 'id'>>;
  cancelRegularization?: Resolver<ResolversTypes['RegularizationRequest'], ParentType, ContextType, RequireFields<MutationCancelRegularizationArgs, 'id'>>;
  changeEmployeeRole?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationChangeEmployeeRoleArgs, 'id' | 'role'>>;
  clockIn?: Resolver<ResolversTypes['Attendance'], ParentType, ContextType, Partial<MutationClockInArgs>>;
  clockOut?: Resolver<ResolversTypes['Attendance'], ParentType, ContextType>;
  createBusinessUnit?: Resolver<ResolversTypes['BusinessUnit'], ParentType, ContextType, RequireFields<MutationCreateBusinessUnitArgs, 'code' | 'name'>>;
  createCostCentre?: Resolver<ResolversTypes['CostCentre'], ParentType, ContextType, RequireFields<MutationCreateCostCentreArgs, 'code' | 'name'>>;
  createDepartment?: Resolver<ResolversTypes['Department'], ParentType, ContextType, RequireFields<MutationCreateDepartmentArgs, 'name'>>;
  createDesignation?: Resolver<ResolversTypes['Designation'], ParentType, ContextType, RequireFields<MutationCreateDesignationArgs, 'title'>>;
  createEmployee?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationCreateEmployeeArgs, 'input'>>;
  createFeedback?: Resolver<ResolversTypes['PerformanceFeedback'], ParentType, ContextType, RequireFields<MutationCreateFeedbackArgs, 'input'>>;
  createGoal?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType, RequireFields<MutationCreateGoalArgs, 'input'>>;
  createIdentityDocumentUploadUrl?: Resolver<ResolversTypes['IdentityDocumentUpload'], ParentType, ContextType, RequireFields<MutationCreateIdentityDocumentUploadUrlArgs, 'contentType' | 'documentId' | 'fileName' | 'fileSize'>>;
  createLeaveType?: Resolver<ResolversTypes['LeaveType'], ParentType, ContextType, RequireFields<MutationCreateLeaveTypeArgs, 'input'>>;
  createLocation?: Resolver<ResolversTypes['Location'], ParentType, ContextType, RequireFields<MutationCreateLocationArgs, 'name'>>;
  createProfilePhotoUploadUrl?: Resolver<ResolversTypes['ProfilePhotoUpload'], ParentType, ContextType, RequireFields<MutationCreateProfilePhotoUploadUrlArgs, 'contentType' | 'fileSize'>>;
  createProject?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationCreateProjectArgs, 'input'>>;
  createProjectTask?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationCreateProjectTaskArgs, 'input' | 'projectId'>>;
  createShift?: Resolver<ResolversTypes['Shift'], ParentType, ContextType, RequireFields<MutationCreateShiftArgs, 'input'>>;
  createStoredDocumentUploadUrl?: Resolver<ResolversTypes['StoredDocumentUpload'], ParentType, ContextType, RequireFields<MutationCreateStoredDocumentUploadUrlArgs, 'contentType' | 'fileName' | 'fileSize' | 'target'>>;
  createTeam?: Resolver<ResolversTypes['Team'], ParentType, ContextType, RequireFields<MutationCreateTeamArgs, 'departmentId' | 'name'>>;
  deleteGoal?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteGoalArgs, 'id'>>;
  deleteGoalKeyResult?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteGoalKeyResultArgs, 'goalId' | 'keyResultId'>>;
  deleteLeaveCalendarDay?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteLeaveCalendarDayArgs, 'id'>>;
  deletePayslip?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeletePayslipArgs, 'id'>>;
  exitEmployee?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationExitEmployeeArgs, 'exitedAt' | 'id'>>;
  getIdentityDocumentDownloadUrl?: Resolver<ResolversTypes['IdentityDocumentDownload'], ParentType, ContextType, RequireFields<MutationGetIdentityDocumentDownloadUrlArgs, 'fileId'>>;
  getStoredDocumentDownloadUrl?: Resolver<ResolversTypes['StoredDocumentDownload'], ParentType, ContextType, RequireFields<MutationGetStoredDocumentDownloadUrlArgs, 'fileId'>>;
  markAllNotificationsRead?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  markNotificationRead?: Resolver<ResolversTypes['Notification'], ParentType, ContextType, RequireFields<MutationMarkNotificationReadArgs, 'id'>>;
  publishPayslip?: Resolver<ResolversTypes['Payslip'], ParentType, ContextType, RequireFields<MutationPublishPayslipArgs, 'employeeId' | 'input'>>;
  reassignManager?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationReassignManagerArgs, 'employeeId'>>;
  registerIdentityDocumentFile?: Resolver<ResolversTypes['IdentityDocumentFile'], ParentType, ContextType, RequireFields<MutationRegisterIdentityDocumentFileArgs, 'contentType' | 'documentId' | 'fileName' | 'fileSize' | 'objectKey'>>;
  registerProfilePhoto?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRegisterProfilePhotoArgs, 'objectKey'>>;
  registerStoredDocument?: Resolver<ResolversTypes['StoredDocument'], ParentType, ContextType, RequireFields<MutationRegisterStoredDocumentArgs, 'contentType' | 'fileName' | 'fileSize' | 'objectKey' | 'target'>>;
  removeEmergencyContact?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRemoveEmergencyContactArgs, 'id'>>;
  removeIdentityDocumentFile?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRemoveIdentityDocumentFileArgs, 'fileId'>>;
  removeProfilePhoto?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  removeProjectMember?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationRemoveProjectMemberArgs, 'employeeId' | 'projectId'>>;
  removeSalaryRevision?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRemoveSalaryRevisionArgs, 'id'>>;
  removeStoredDocument?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRemoveStoredDocumentArgs, 'fileId'>>;
  requestRegularization?: Resolver<ResolversTypes['RegularizationRequest'], ParentType, ContextType, RequireFields<MutationRequestRegularizationArgs, 'input'>>;
  reviewGoal?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType, RequireFields<MutationReviewGoalArgs, 'decision' | 'id'>>;
  reviewGoalChangeRequest?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationReviewGoalChangeRequestArgs, 'decision' | 'id'>>;
  reviewLeave?: Resolver<ResolversTypes['LeaveRequest'], ParentType, ContextType, RequireFields<MutationReviewLeaveArgs, 'id'>>;
  reviewRegularization?: Resolver<ResolversTypes['RegularizationRequest'], ParentType, ContextType, RequireFields<MutationReviewRegularizationArgs, 'approve' | 'id'>>;
  reviewTimesheet?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationReviewTimesheetArgs, 'approve' | 'employeeId' | 'taskId' | 'weekStart'>>;
  saveIdentityDocument?: Resolver<ResolversTypes['IdentityDocument'], ParentType, ContextType, RequireFields<MutationSaveIdentityDocumentArgs, 'employeeId' | 'input'>>;
  saveLeaveCalendarDay?: Resolver<ResolversTypes['LeaveCalendarDay'], ParentType, ContextType, RequireFields<MutationSaveLeaveCalendarDayArgs, 'input'>>;
  saveTimesheetEntries?: Resolver<ResolversTypes['Timesheet'], ParentType, ContextType, RequireFields<MutationSaveTimesheetEntriesArgs, 'entries' | 'weekStart'>>;
  setBankAccount?: Resolver<ResolversTypes['BankAccount'], ParentType, ContextType, RequireFields<MutationSetBankAccountArgs, 'employeeId' | 'input'>>;
  setDefaultShift?: Resolver<ResolversTypes['Shift'], ParentType, ContextType, RequireFields<MutationSetDefaultShiftArgs, 'id'>>;
  setEmployeeLeaveCalendarGroup?: Resolver<ResolversTypes['LeaveCalendarEmployee'], ParentType, ContextType, RequireFields<MutationSetEmployeeLeaveCalendarGroupArgs, 'employeeId' | 'group'>>;
  setIdentityDocument?: Resolver<ResolversTypes['IdentityDocument'], ParentType, ContextType, RequireFields<MutationSetIdentityDocumentArgs, 'employeeId' | 'input'>>;
  setLeaveTypeActive?: Resolver<ResolversTypes['LeaveType'], ParentType, ContextType, RequireFields<MutationSetLeaveTypeActiveArgs, 'id' | 'isActive'>>;
  setOrganizationUnitActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationSetOrganizationUnitActiveArgs, 'entity' | 'id' | 'isActive'>>;
  setPayrollProfile?: Resolver<ResolversTypes['PayrollProfile'], ParentType, ContextType, RequireFields<MutationSetPayrollProfileArgs, 'employeeId' | 'input'>>;
  setProjectMember?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationSetProjectMemberArgs, 'employeeId' | 'projectId'>>;
  setProjectStatus?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationSetProjectStatusArgs, 'id' | 'status'>>;
  setProjectTaskActive?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationSetProjectTaskActiveArgs, 'id' | 'isActive'>>;
  setShiftActive?: Resolver<ResolversTypes['Shift'], ParentType, ContextType, RequireFields<MutationSetShiftActiveArgs, 'id' | 'isActive'>>;
  submitTimesheet?: Resolver<ResolversTypes['Timesheet'], ParentType, ContextType, RequireFields<MutationSubmitTimesheetArgs, 'weekStart'>>;
  updateBusinessUnit?: Resolver<ResolversTypes['BusinessUnit'], ParentType, ContextType, RequireFields<MutationUpdateBusinessUnitArgs, 'code' | 'id' | 'name'>>;
  updateCompany?: Resolver<ResolversTypes['Company'], ParentType, ContextType, RequireFields<MutationUpdateCompanyArgs, 'name'>>;
  updateCostCentre?: Resolver<ResolversTypes['CostCentre'], ParentType, ContextType, RequireFields<MutationUpdateCostCentreArgs, 'code' | 'id' | 'name'>>;
  updateDepartment?: Resolver<ResolversTypes['Department'], ParentType, ContextType, RequireFields<MutationUpdateDepartmentArgs, 'id' | 'name'>>;
  updateDesignation?: Resolver<ResolversTypes['Designation'], ParentType, ContextType, RequireFields<MutationUpdateDesignationArgs, 'id' | 'title'>>;
  updateEmergencyContact?: Resolver<ResolversTypes['EmergencyContact'], ParentType, ContextType, RequireFields<MutationUpdateEmergencyContactArgs, 'id' | 'input'>>;
  updateEmployee?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationUpdateEmployeeArgs, 'id' | 'input'>>;
  updateEmployeeProfile?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationUpdateEmployeeProfileArgs, 'employeeId' | 'input'>>;
  updateGoal?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType, RequireFields<MutationUpdateGoalArgs, 'id' | 'input'>>;
  updateGoalKeyResult?: Resolver<ResolversTypes['GoalKeyResult'], ParentType, ContextType, RequireFields<MutationUpdateGoalKeyResultArgs, 'goalId' | 'input' | 'keyResultId'>>;
  updateGoalProgress?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType, RequireFields<MutationUpdateGoalProgressArgs, 'id' | 'progress'>>;
  updateLeaveType?: Resolver<ResolversTypes['LeaveType'], ParentType, ContextType, RequireFields<MutationUpdateLeaveTypeArgs, 'id' | 'input'>>;
  updateLocation?: Resolver<ResolversTypes['Location'], ParentType, ContextType, RequireFields<MutationUpdateLocationArgs, 'id' | 'name'>>;
  updateMyProfile?: Resolver<ResolversTypes['Employee'], ParentType, ContextType, RequireFields<MutationUpdateMyProfileArgs, 'input'>>;
  updateProject?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationUpdateProjectArgs, 'id' | 'input'>>;
  updateProjectTask?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationUpdateProjectTaskArgs, 'id' | 'input'>>;
  updateShift?: Resolver<ResolversTypes['Shift'], ParentType, ContextType, RequireFields<MutationUpdateShiftArgs, 'id' | 'input'>>;
  updateTeam?: Resolver<ResolversTypes['Team'], ParentType, ContextType, RequireFields<MutationUpdateTeamArgs, 'departmentId' | 'id' | 'name'>>;
  upsertPayrollProfile?: Resolver<ResolversTypes['PayrollProfile'], ParentType, ContextType, RequireFields<MutationUpsertPayrollProfileArgs, 'employeeId' | 'input'>>;
  verifyIdentityDocument?: Resolver<ResolversTypes['IdentityDocument'], ParentType, ContextType, RequireFields<MutationVerifyIdentityDocumentArgs, 'id' | 'verified'>>;
};

export type MySalaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['MySalary'] = ResolversParentTypes['MySalary']> = {
  currentAnnualCompensation?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  payCycle?: Resolver<ResolversTypes['PayCycle'], ParentType, ContextType>;
  revisions?: Resolver<Array<ResolversTypes['SalaryRevision']>, ParentType, ContextType>;
  taxRegime?: Resolver<ResolversTypes['TaxRegime'], ParentType, ContextType>;
};

export type NewJoinerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['NewJoiner'] = ResolversParentTypes['NewJoiner']> = {
  department?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  joinedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type NotificationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Notification'] = ResolversParentTypes['Notification']> = {
  body?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  entity?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  entityId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  link?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  readAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['NotificationType'], ParentType, ContextType>;
};

export type NotificationPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['NotificationPage'] = ResolversParentTypes['NotificationPage']> = {
  items?: Resolver<Array<ResolversTypes['Notification']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type OnLeaveTodayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OnLeaveToday'] = ResolversParentTypes['OnLeaveToday']> = {
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  halfDay?: Resolver<Maybe<ResolversTypes['HalfDayPart']>, ParentType, ContextType>;
  leaveType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type OrgNodeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrgNode'] = ResolversParentTypes['OrgNode']> = {
  children?: Resolver<Array<ResolversTypes['OrgNode']>, ParentType, ContextType>;
  employee?: Resolver<ResolversTypes['DirectoryEmployee'], ParentType, ContextType>;
  reportsCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type OrganizationHistoryEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrganizationHistoryEntry'] = ResolversParentTypes['OrganizationHistoryEntry']> = {
  changedBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  description?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  effectiveAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employeeId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  eventType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  field?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  newValue?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  oldValue?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reason?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type OrganizationStatResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrganizationStat'] = ResolversParentTypes['OrganizationStat']> = {
  count?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type OrganizationStatsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OrganizationStats'] = ResolversParentTypes['OrganizationStats']> = {
  byBusinessUnit?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byCostCentre?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byDepartment?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byDesignation?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byEmploymentType?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byLocation?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byStatus?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  byTeam?: Resolver<Array<ResolversTypes['OrganizationStat']>, ParentType, ContextType>;
  totalActiveEmployees?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PastDueWeekResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PastDueWeek'] = ResolversParentTypes['PastDueWeek']> = {
  expectedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  loggedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reason?: Resolver<ResolversTypes['PastDueReason'], ParentType, ContextType>;
  weekEnd?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type PaymentInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PaymentInfo'] = ResolversParentTypes['PaymentInfo']> = {
  accountHolder?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  accountNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  bankName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  branch?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  ifsc?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  mode?: Resolver<ResolversTypes['PaymentMode'], ParentType, ContextType>;
};

export type PayrollCycleSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PayrollCycleSummary'] = ResolversParentTypes['PayrollCycleSummary']> = {
  lossOfPayDays?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  month?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  periodEnd?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  periodStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  workingDays?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  year?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PayrollProfileResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PayrollProfile'] = ResolversParentTypes['PayrollProfile']> = {
  bankBranch?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  employeeId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  esiEligible?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  esiNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lwfEnabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  payCycle?: Resolver<ResolversTypes['PayCycle'], ParentType, ContextType>;
  paymentMode?: Resolver<ResolversTypes['PaymentMode'], ParentType, ContextType>;
  pfAccountName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  pfEnabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  pfJoinedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  pfNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  taxRegime?: Resolver<ResolversTypes['TaxRegime'], ParentType, ContextType>;
  uan?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type PayslipResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Payslip'] = ResolversParentTypes['Payslip']> = {
  contributions?: Resolver<Array<ResolversTypes['PayslipLine']>, ParentType, ContextType>;
  details?: Resolver<ResolversTypes['PayslipEmployeeDetails'], ParentType, ContextType>;
  earnings?: Resolver<Array<ResolversTypes['PayslipLine']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lossOfPayDays?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  month?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  netPay?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  payableDays?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  periodEnd?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  periodStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  publishedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalContributions?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  totalEarnings?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  totalWorkingDays?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  year?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type PayslipEmployeeDetailsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PayslipEmployeeDetails'] = ResolversParentTypes['PayslipEmployeeDetails']> = {
  bankAccountMasked?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  bankName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  companyName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dateJoined?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  department?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  designation?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  employeeCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  employeeName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  esiNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  ifsc?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  panMasked?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  paymentMode?: Resolver<Maybe<ResolversTypes['PaymentMode']>, ParentType, ContextType>;
  pfNumber?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  uan?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type PayslipLineResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PayslipLine'] = ResolversParentTypes['PayslipLine']> = {
  amount?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type PerformanceEmployeeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PerformanceEmployee'] = ResolversParentTypes['PerformanceEmployee']> = {
  departmentId?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  employeeCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  managerId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
};

export type PerformanceFeedbackResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PerformanceFeedback'] = ResolversParentTypes['PerformanceFeedback']> = {
  category?: Resolver<ResolversTypes['FeedbackCategory'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  recipient?: Resolver<ResolversTypes['PerformanceEmployee'], ParentType, ContextType>;
  sender?: Resolver<ResolversTypes['PerformanceEmployee'], ParentType, ContextType>;
  visibility?: Resolver<ResolversTypes['FeedbackVisibility'], ParentType, ContextType>;
};

export type PerformanceGoalResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PerformanceGoal'] = ResolversParentTypes['PerformanceGoal']> = {
  approvalStatus?: Resolver<ResolversTypes['GoalApprovalStatus'], ParentType, ContextType>;
  changeRequestPending?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  deletionRequested?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dueAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employee?: Resolver<Maybe<ResolversTypes['PerformanceEmployee']>, ParentType, ContextType>;
  history?: Resolver<Array<ResolversTypes['GoalHistory']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  keyResults?: Resolver<Array<ResolversTypes['GoalKeyResult']>, ParentType, ContextType>;
  priority?: Resolver<ResolversTypes['GoalPriority'], ParentType, ContextType>;
  progress?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['GoalScope'], ParentType, ContextType>;
  startsAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['PerformanceGoalStatus'], ParentType, ContextType>;
  successMetric?: Resolver<Maybe<ResolversTypes['SuccessMetric']>, ParentType, ContextType>;
  target?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type PfInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PfInfo'] = ResolversParentTypes['PfInfo']> = {
  accountName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  enabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  joinedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  number?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  uan?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type ProfilePhotoUploadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProfilePhotoUpload'] = ResolversParentTypes['ProfilePhotoUpload']> = {
  objectKey?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  uploadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProjectResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Project'] = ResolversParentTypes['Project']> = {
  clientName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  endsOn?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  members?: Resolver<Array<ResolversTypes['ProjectMember']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startsOn?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ProjectStatus'], ParentType, ContextType>;
  tasks?: Resolver<Array<ResolversTypes['ProjectTask']>, ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type ProjectMemberResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectMember'] = ResolversParentTypes['ProjectMember']> = {
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['ProjectRole'], ParentType, ContextType>;
};

export type ProjectPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectPage'] = ResolversParentTypes['ProjectPage']> = {
  items?: Resolver<Array<ResolversTypes['Project']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type ProjectRefResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectRef'] = ResolversParentTypes['ProjectRef']> = {
  clientName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProjectTaskResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectTask'] = ResolversParentTypes['ProjectTask']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['TaskKind'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProjectTimeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectTime'] = ResolversParentTypes['ProjectTime']> = {
  approvedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  project?: Resolver<ResolversTypes['ProjectRef'], ParentType, ContextType>;
  tasks?: Resolver<Array<ResolversTypes['TaskTime']>, ParentType, ContextType>;
  totalMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type ProjectTimesheetWeekResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectTimesheetWeek'] = ResolversParentTypes['ProjectTimesheetWeek']> = {
  billableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nonBillableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TimesheetStatus'], ParentType, ContextType>;
  submittedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  tasks?: Resolver<Array<ResolversTypes['TaskTime']>, ParentType, ContextType>;
  totalMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  weekEnd?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ProjectTimesheetsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ProjectTimesheets'] = ResolversParentTypes['ProjectTimesheets']> = {
  billableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nonBillableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  weeks?: Resolver<Array<ResolversTypes['ProjectTimesheetWeek']>, ParentType, ContextType>;
};

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  attendance?: Resolver<ResolversTypes['AttendancePage'], ParentType, ContextType, Partial<QueryAttendanceArgs>>;
  attendanceStats?: Resolver<ResolversTypes['AttendanceStats'], ParentType, ContextType, RequireFields<QueryAttendanceStatsArgs, 'period'>>;
  auditLogs?: Resolver<ResolversTypes['AuditLogPage'], ParentType, ContextType, Partial<QueryAuditLogsArgs>>;
  businessUnits?: Resolver<ResolversTypes['BusinessUnitPage'], ParentType, ContextType, Partial<QueryBusinessUnitsArgs>>;
  company?: Resolver<ResolversTypes['Company'], ParentType, ContextType>;
  costCentres?: Resolver<ResolversTypes['CostCentrePage'], ParentType, ContextType, Partial<QueryCostCentresArgs>>;
  dashboardStats?: Resolver<ResolversTypes['DashboardStats'], ParentType, ContextType>;
  departments?: Resolver<ResolversTypes['DepartmentPage'], ParentType, ContextType, Partial<QueryDepartmentsArgs>>;
  designations?: Resolver<ResolversTypes['DesignationPage'], ParentType, ContextType, Partial<QueryDesignationsArgs>>;
  directReports?: Resolver<ResolversTypes['DirectoryPage'], ParentType, ContextType, Partial<QueryDirectReportsArgs>>;
  employee?: Resolver<Maybe<ResolversTypes['Employee']>, ParentType, ContextType, RequireFields<QueryEmployeeArgs, 'id'>>;
  employeeCard?: Resolver<Maybe<ResolversTypes['DirectoryEmployee']>, ParentType, ContextType, RequireFields<QueryEmployeeCardArgs, 'employeeId'>>;
  employeeClockStatus?: Resolver<ResolversTypes['EmployeeClockStatus'], ParentType, ContextType, RequireFields<QueryEmployeeClockStatusArgs, 'employeeId'>>;
  employeeDirectory?: Resolver<ResolversTypes['DirectoryPage'], ParentType, ContextType, Partial<QueryEmployeeDirectoryArgs>>;
  employeeFinance?: Resolver<ResolversTypes['EmployeeFinance'], ParentType, ContextType, RequireFields<QueryEmployeeFinanceArgs, 'employeeId'>>;
  employeeLeaveBalances?: Resolver<Array<ResolversTypes['LeaveBalance']>, ParentType, ContextType, RequireFields<QueryEmployeeLeaveBalancesArgs, 'employeeId'>>;
  employeeOrganizationHistory?: Resolver<Array<ResolversTypes['OrganizationHistoryEntry']>, ParentType, ContextType, RequireFields<QueryEmployeeOrganizationHistoryArgs, 'employeeId'>>;
  employeeTimesheet?: Resolver<ResolversTypes['Timesheet'], ParentType, ContextType, RequireFields<QueryEmployeeTimesheetArgs, 'employeeId' | 'weekStart'>>;
  employees?: Resolver<ResolversTypes['EmployeePage'], ParentType, ContextType, Partial<QueryEmployeesArgs>>;
  feedback?: Resolver<ResolversTypes['PerformanceFeedback'], ParentType, ContextType, RequireFields<QueryFeedbackArgs, 'id'>>;
  feedbackHistory?: Resolver<Array<ResolversTypes['PerformanceFeedback']>, ParentType, ContextType, Partial<QueryFeedbackHistoryArgs>>;
  goal?: Resolver<ResolversTypes['PerformanceGoal'], ParentType, ContextType, RequireFields<QueryGoalArgs, 'id'>>;
  goals?: Resolver<Array<ResolversTypes['PerformanceGoal']>, ParentType, ContextType, Partial<QueryGoalsArgs>>;
  leaveCalendar?: Resolver<Array<ResolversTypes['LeaveRequest']>, ParentType, ContextType, RequireFields<QueryLeaveCalendarArgs, 'from' | 'to'>>;
  leaveCalendarDays?: Resolver<Array<ResolversTypes['LeaveCalendarDay']>, ParentType, ContextType, RequireFields<QueryLeaveCalendarDaysArgs, 'year'>>;
  leaveCalendarEmployees?: Resolver<Array<ResolversTypes['LeaveCalendarEmployee']>, ParentType, ContextType, Partial<QueryLeaveCalendarEmployeesArgs>>;
  leaveQueue?: Resolver<ResolversTypes['LeaveRequestPage'], ParentType, ContextType, Partial<QueryLeaveQueueArgs>>;
  leaveRequest?: Resolver<ResolversTypes['LeaveRequest'], ParentType, ContextType, RequireFields<QueryLeaveRequestArgs, 'id'>>;
  leaveTypes?: Resolver<Array<ResolversTypes['LeaveType']>, ParentType, ContextType, Partial<QueryLeaveTypesArgs>>;
  locations?: Resolver<ResolversTypes['LocationPage'], ParentType, ContextType, Partial<QueryLocationsArgs>>;
  me?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  myAllocatedProjects?: Resolver<Array<ResolversTypes['AllocatedProject']>, ParentType, ContextType, Partial<QueryMyAllocatedProjectsArgs>>;
  myAttendanceLog?: Resolver<Array<ResolversTypes['AttendanceLogDay']>, ParentType, ContextType, RequireFields<QueryMyAttendanceLogArgs, 'from' | 'to'>>;
  myAttendanceToday?: Resolver<Maybe<ResolversTypes['Attendance']>, ParentType, ContextType>;
  myFinanceSummary?: Resolver<ResolversTypes['FinanceSummary'], ParentType, ContextType>;
  myGoals?: Resolver<Array<ResolversTypes['PerformanceGoal']>, ParentType, ContextType>;
  myLeaveBalances?: Resolver<Array<ResolversTypes['LeaveBalance']>, ParentType, ContextType, Partial<QueryMyLeaveBalancesArgs>>;
  myLeaveCalendarGroup?: Resolver<ResolversTypes['LeaveCalendarGroup'], ParentType, ContextType>;
  myLeaveGender?: Resolver<Maybe<ResolversTypes['Gender']>, ParentType, ContextType>;
  myLeaveRequests?: Resolver<ResolversTypes['LeaveRequestList'], ParentType, ContextType, Partial<QueryMyLeaveRequestsArgs>>;
  myManager?: Resolver<Maybe<ResolversTypes['DirectoryEmployee']>, ParentType, ContextType>;
  myPastDueTimesheets?: Resolver<Array<ResolversTypes['PastDueWeek']>, ParentType, ContextType>;
  myPayslipYears?: Resolver<Array<ResolversTypes['Int']>, ParentType, ContextType>;
  myPayslips?: Resolver<Array<ResolversTypes['Payslip']>, ParentType, ContextType, Partial<QueryMyPayslipsArgs>>;
  myProfile?: Resolver<Maybe<ResolversTypes['Employee']>, ParentType, ContextType>;
  myProjectTime?: Resolver<Array<ResolversTypes['ProjectTime']>, ParentType, ContextType, RequireFields<QueryMyProjectTimeArgs, 'from' | 'to'>>;
  myProjectTimesheets?: Resolver<ResolversTypes['ProjectTimesheets'], ParentType, ContextType, RequireFields<QueryMyProjectTimesheetsArgs, 'from' | 'projectId' | 'to'>>;
  myRegularizationBalance?: Resolver<ResolversTypes['RegularizationBalance'], ParentType, ContextType>;
  myRegularizations?: Resolver<ResolversTypes['RegularizationPage'], ParentType, ContextType, Partial<QueryMyRegularizationsArgs>>;
  myRejectedTimesheets?: Resolver<ResolversTypes['RejectedTimesheetPage'], ParentType, ContextType, Partial<QueryMyRejectedTimesheetsArgs>>;
  mySalary?: Resolver<ResolversTypes['MySalary'], ParentType, ContextType>;
  myTimeSummary?: Resolver<ResolversTypes['TimeSummary'], ParentType, ContextType, RequireFields<QueryMyTimeSummaryArgs, 'from' | 'to'>>;
  myTimesheet?: Resolver<ResolversTypes['Timesheet'], ParentType, ContextType, RequireFields<QueryMyTimesheetArgs, 'weekStart'>>;
  myTimesheetActivity?: Resolver<Array<ResolversTypes['TimesheetActivityItem']>, ParentType, ContextType, RequireFields<QueryMyTimesheetActivityArgs, 'weekStart'>>;
  notifications?: Resolver<ResolversTypes['NotificationPage'], ParentType, ContextType, Partial<QueryNotificationsArgs>>;
  onLeaveToday?: Resolver<Array<ResolversTypes['OnLeaveToday']>, ParentType, ContextType>;
  orgTree?: Resolver<Array<ResolversTypes['OrgNode']>, ParentType, ContextType, Partial<QueryOrgTreeArgs>>;
  organizationStats?: Resolver<ResolversTypes['OrganizationStats'], ParentType, ContextType>;
  pendingApprovalsCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingGoalApprovals?: Resolver<Array<ResolversTypes['PerformanceGoal']>, ParentType, ContextType>;
  pendingGoalChangeRequests?: Resolver<Array<ResolversTypes['GoalChangeRequest']>, ParentType, ContextType>;
  pendingLeaveApprovals?: Resolver<ResolversTypes['LeaveRequestList'], ParentType, ContextType, Partial<QueryPendingLeaveApprovalsArgs>>;
  project?: Resolver<Maybe<ResolversTypes['Project']>, ParentType, ContextType, RequireFields<QueryProjectArgs, 'id'>>;
  projects?: Resolver<ResolversTypes['ProjectPage'], ParentType, ContextType, Partial<QueryProjectsArgs>>;
  regularizationQueue?: Resolver<ResolversTypes['RegularizationPage'], ParentType, ContextType, Partial<QueryRegularizationQueueArgs>>;
  remoteToday?: Resolver<Array<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  reportingChain?: Resolver<Array<ResolversTypes['DirectoryEmployee']>, ParentType, ContextType, Partial<QueryReportingChainArgs>>;
  shifts?: Resolver<Array<ResolversTypes['Shift']>, ParentType, ContextType>;
  storedDocuments?: Resolver<Array<ResolversTypes['StoredDocument']>, ParentType, ContextType, RequireFields<QueryStoredDocumentsArgs, 'target'>>;
  teamTimesheets?: Resolver<ResolversTypes['TeamTimesheetPage'], ParentType, ContextType, RequireFields<QueryTeamTimesheetsArgs, 'weekStart'>>;
  teams?: Resolver<ResolversTypes['TeamPage'], ParentType, ContextType, Partial<QueryTeamsArgs>>;
  timesheetQueue?: Resolver<ResolversTypes['TimesheetApprovalPage'], ParentType, ContextType, Partial<QueryTimesheetQueueArgs>>;
  unreadNotificationCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type RegularizationBalanceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RegularizationBalance'] = ResolversParentTypes['RegularizationBalance']> = {
  limit?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  remaining?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  used?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type RegularizationEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RegularizationEntry'] = ResolversParentTypes['RegularizationEntry']> = {
  clockIn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  clockOut?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type RegularizationPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RegularizationPage'] = ResolversParentTypes['RegularizationPage']> = {
  items?: Resolver<Array<ResolversTypes['RegularizationRequest']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type RegularizationRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RegularizationRequest'] = ResolversParentTypes['RegularizationRequest']> = {
  clockIn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  clockOut?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  entries?: Resolver<Array<ResolversTypes['RegularizationEntry']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  reason?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  reviewNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedBy?: Resolver<Maybe<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['RegularizationStatus'], ParentType, ContextType>;
};

export type RejectedTimesheetResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RejectedTimesheet'] = ResolversParentTypes['RejectedTimesheet']> = {
  entries?: Resolver<Array<ResolversTypes['TimesheetEntry']>, ParentType, ContextType>;
  task?: Resolver<ResolversTypes['TaskRef'], ParentType, ContextType>;
  totalMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type RejectedTimesheetPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RejectedTimesheetPage'] = ResolversParentTypes['RejectedTimesheetPage']> = {
  items?: Resolver<Array<ResolversTypes['RejectedTimesheet']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type SalaryComponentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SalaryComponent'] = ResolversParentTypes['SalaryComponent']> = {
  annualAmount?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type SalaryRevisionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SalaryRevision'] = ResolversParentTypes['SalaryRevision']> = {
  annualAmount?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  components?: Resolver<Array<ResolversTypes['SalaryComponent']>, ParentType, ContextType>;
  effectiveFrom?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isCurrent?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type ShiftResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Shift'] = ResolversParentTypes['Shift']> = {
  breakMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  endTime?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fullDayMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  graceMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  halfDayMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isDefault?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startTime?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type StatutoryInfoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['StatutoryInfo'] = ResolversParentTypes['StatutoryInfo']> = {
  esi?: Resolver<ResolversTypes['EsiInfo'], ParentType, ContextType>;
  lwf?: Resolver<ResolversTypes['LwfInfo'], ParentType, ContextType>;
  pf?: Resolver<ResolversTypes['PfInfo'], ParentType, ContextType>;
};

export type StoredDocumentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['StoredDocument'] = ResolversParentTypes['StoredDocument']> = {
  contentType?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fileName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fileSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['StoredDocumentScope'], ParentType, ContextType>;
};

export type StoredDocumentDownloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['StoredDocumentDownload'] = ResolversParentTypes['StoredDocumentDownload']> = {
  downloadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type StoredDocumentUploadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['StoredDocumentUpload'] = ResolversParentTypes['StoredDocumentUpload']> = {
  objectKey?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  uploadUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type SuccessMetricResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SuccessMetric'] = ResolversParentTypes['SuccessMetric']> = {
  autoUpdate?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  dataSource?: Resolver<Maybe<ResolversTypes['GoalDataSource']>, ParentType, ContextType>;
  direction?: Resolver<ResolversTypes['GoalProgressDirection'], ParentType, ContextType>;
  endValue?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  metricName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  progressType?: Resolver<ResolversTypes['GoalProgressType'], ParentType, ContextType>;
  startValue?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
};

export type TaskRefResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TaskRef'] = ResolversParentTypes['TaskRef']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['TaskKind'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  project?: Resolver<ResolversTypes['ProjectRef'], ParentType, ContextType>;
};

export type TaskTimeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TaskTime'] = ResolversParentTypes['TaskTime']> = {
  minutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  task?: Resolver<ResolversTypes['TaskRef'], ParentType, ContextType>;
};

export type TeamResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Team'] = ResolversParentTypes['Team']> = {
  department?: Resolver<ResolversTypes['Department'], ParentType, ContextType>;
  employeeCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  leadId?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type TeamPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TeamPage'] = ResolversParentTypes['TeamPage']> = {
  items?: Resolver<Array<ResolversTypes['Team']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TeamTimesheetPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TeamTimesheetPage'] = ResolversParentTypes['TeamTimesheetPage']> = {
  items?: Resolver<Array<ResolversTypes['TeamTimesheetRow']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TeamTimesheetRowResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TeamTimesheetRow'] = ResolversParentTypes['TeamTimesheetRow']> = {
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  expectedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  loggedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TimesheetStatus'], ParentType, ContextType>;
};

export type TimeSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimeSummary'] = ResolversParentTypes['TimeSummary']> = {
  totals?: Resolver<ResolversTypes['TimesheetTotals'], ParentType, ContextType>;
  weeks?: Resolver<Array<ResolversTypes['TimeSummaryWeek']>, ParentType, ContextType>;
};

export type TimeSummaryWeekResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimeSummaryWeek'] = ResolversParentTypes['TimeSummaryWeek']> = {
  billableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  expectedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  loggedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nonBillableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  timeOffMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type TimesheetResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Timesheet'] = ResolversParentTypes['Timesheet']> = {
  days?: Resolver<Array<ResolversTypes['TimesheetDay']>, ParentType, ContextType>;
  rows?: Resolver<Array<ResolversTypes['TimesheetRow']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TimesheetStatus'], ParentType, ContextType>;
  totals?: Resolver<ResolversTypes['TimesheetTotals'], ParentType, ContextType>;
  weekEnd?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type TimesheetActivityItemResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetActivityItem'] = ResolversParentTypes['TimesheetActivityItem']> = {
  action?: Resolver<ResolversTypes['TimesheetAction'], ParentType, ContextType>;
  actor?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  days?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  note?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  taskCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TimesheetApprovalResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetApproval'] = ResolversParentTypes['TimesheetApproval']> = {
  employee?: Resolver<ResolversTypes['EmployeeRef'], ParentType, ContextType>;
  entries?: Resolver<Array<ResolversTypes['TimesheetEntry']>, ParentType, ContextType>;
  task?: Resolver<ResolversTypes['TaskRef'], ParentType, ContextType>;
  totalMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  weekStart?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type TimesheetApprovalPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetApprovalPage'] = ResolversParentTypes['TimesheetApprovalPage']> = {
  items?: Resolver<Array<ResolversTypes['TimesheetApproval']>, ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pageSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TimesheetDayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetDay'] = ResolversParentTypes['TimesheetDay']> = {
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  isWeeklyOff?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  minutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  timeOffMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TimesheetEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetEntry'] = ResolversParentTypes['TimesheetEntry']> = {
  comment?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  minutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reviewNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reviewedBy?: Resolver<Maybe<ResolversTypes['EmployeeRef']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['EntryStatus'], ParentType, ContextType>;
};

export type TimesheetRowResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetRow'] = ResolversParentTypes['TimesheetRow']> = {
  canReview?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  entries?: Resolver<Array<ResolversTypes['TimesheetEntry']>, ParentType, ContextType>;
  task?: Resolver<ResolversTypes['TaskRef'], ParentType, ContextType>;
};

export type TimesheetTotalsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['TimesheetTotals'] = ResolversParentTypes['TimesheetTotals']> = {
  billableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  expectedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  loggedMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nonBillableMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  timeOffMinutes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type UserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = {
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  employee?: Resolver<Maybe<ResolversTypes['EmployeeProfile']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
};

export type Resolvers<ContextType = GraphQLContext> = {
  AllocatedProject?: AllocatedProjectResolvers<ContextType>;
  Anniversary?: AnniversaryResolvers<ContextType>;
  Arrival?: ArrivalResolvers<ContextType>;
  Attendance?: AttendanceResolvers<ContextType>;
  AttendanceLogDay?: AttendanceLogDayResolvers<ContextType>;
  AttendancePage?: AttendancePageResolvers<ContextType>;
  AttendanceSession?: AttendanceSessionResolvers<ContextType>;
  AttendanceStatBlock?: AttendanceStatBlockResolvers<ContextType>;
  AttendanceStats?: AttendanceStatsResolvers<ContextType>;
  AuditLog?: AuditLogResolvers<ContextType>;
  AuditLogPage?: AuditLogPageResolvers<ContextType>;
  BankAccount?: BankAccountResolvers<ContextType>;
  Birthday?: BirthdayResolvers<ContextType>;
  BusinessUnit?: BusinessUnitResolvers<ContextType>;
  BusinessUnitPage?: BusinessUnitPageResolvers<ContextType>;
  Company?: CompanyResolvers<ContextType>;
  CostCentre?: CostCentreResolvers<ContextType>;
  CostCentrePage?: CostCentrePageResolvers<ContextType>;
  DashboardStats?: DashboardStatsResolvers<ContextType>;
  Department?: DepartmentResolvers<ContextType>;
  DepartmentPage?: DepartmentPageResolvers<ContextType>;
  Designation?: DesignationResolvers<ContextType>;
  DesignationPage?: DesignationPageResolvers<ContextType>;
  DirectoryEmployee?: DirectoryEmployeeResolvers<ContextType>;
  DirectoryPage?: DirectoryPageResolvers<ContextType>;
  DirectoryPerson?: DirectoryPersonResolvers<ContextType>;
  EmergencyContact?: EmergencyContactResolvers<ContextType>;
  Employee?: EmployeeResolvers<ContextType>;
  EmployeeEducation?: EmployeeEducationResolvers<ContextType>;
  EmployeeExperience?: EmployeeExperienceResolvers<ContextType>;
  EmployeeFamilyMember?: EmployeeFamilyMemberResolvers<ContextType>;
  EmployeeFinance?: EmployeeFinanceResolvers<ContextType>;
  EmployeeJobProfileDetails?: EmployeeJobProfileDetailsResolvers<ContextType>;
  EmployeePage?: EmployeePageResolvers<ContextType>;
  EmployeeProfile?: EmployeeProfileResolvers<ContextType>;
  EmployeeProfileDetails?: EmployeeProfileDetailsResolvers<ContextType>;
  EmployeeRef?: EmployeeRefResolvers<ContextType>;
  EsiInfo?: EsiInfoResolvers<ContextType>;
  FinanceSummary?: FinanceSummaryResolvers<ContextType>;
  GoalChangeRequest?: GoalChangeRequestResolvers<ContextType>;
  GoalHistory?: GoalHistoryResolvers<ContextType>;
  GoalKeyResult?: GoalKeyResultResolvers<ContextType>;
  GoalKeyResultDetails?: GoalKeyResultDetailsResolvers<ContextType>;
  IdentityDocument?: IdentityDocumentResolvers<ContextType>;
  IdentityDocumentDownload?: IdentityDocumentDownloadResolvers<ContextType>;
  IdentityDocumentFile?: IdentityDocumentFileResolvers<ContextType>;
  IdentityDocumentUpload?: IdentityDocumentUploadResolvers<ContextType>;
  LeaveBalance?: LeaveBalanceResolvers<ContextType>;
  LeaveCalendarDay?: LeaveCalendarDayResolvers<ContextType>;
  LeaveCalendarEmployee?: LeaveCalendarEmployeeResolvers<ContextType>;
  LeaveEmployee?: LeaveEmployeeResolvers<ContextType>;
  LeaveRequest?: LeaveRequestResolvers<ContextType>;
  LeaveRequestList?: LeaveRequestListResolvers<ContextType>;
  LeaveRequestPage?: LeaveRequestPageResolvers<ContextType>;
  LeaveType?: LeaveTypeResolvers<ContextType>;
  Location?: LocationResolvers<ContextType>;
  LocationPage?: LocationPageResolvers<ContextType>;
  LogLeave?: LogLeaveResolvers<ContextType>;
  LwfInfo?: LwfInfoResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  MySalary?: MySalaryResolvers<ContextType>;
  NewJoiner?: NewJoinerResolvers<ContextType>;
  Notification?: NotificationResolvers<ContextType>;
  NotificationPage?: NotificationPageResolvers<ContextType>;
  OnLeaveToday?: OnLeaveTodayResolvers<ContextType>;
  OrgNode?: OrgNodeResolvers<ContextType>;
  OrganizationHistoryEntry?: OrganizationHistoryEntryResolvers<ContextType>;
  OrganizationStat?: OrganizationStatResolvers<ContextType>;
  OrganizationStats?: OrganizationStatsResolvers<ContextType>;
  PastDueWeek?: PastDueWeekResolvers<ContextType>;
  PaymentInfo?: PaymentInfoResolvers<ContextType>;
  PayrollCycleSummary?: PayrollCycleSummaryResolvers<ContextType>;
  PayrollProfile?: PayrollProfileResolvers<ContextType>;
  Payslip?: PayslipResolvers<ContextType>;
  PayslipEmployeeDetails?: PayslipEmployeeDetailsResolvers<ContextType>;
  PayslipLine?: PayslipLineResolvers<ContextType>;
  PerformanceEmployee?: PerformanceEmployeeResolvers<ContextType>;
  PerformanceFeedback?: PerformanceFeedbackResolvers<ContextType>;
  PerformanceGoal?: PerformanceGoalResolvers<ContextType>;
  PfInfo?: PfInfoResolvers<ContextType>;
  ProfilePhotoUpload?: ProfilePhotoUploadResolvers<ContextType>;
  Project?: ProjectResolvers<ContextType>;
  ProjectMember?: ProjectMemberResolvers<ContextType>;
  ProjectPage?: ProjectPageResolvers<ContextType>;
  ProjectRef?: ProjectRefResolvers<ContextType>;
  ProjectTask?: ProjectTaskResolvers<ContextType>;
  ProjectTime?: ProjectTimeResolvers<ContextType>;
  ProjectTimesheetWeek?: ProjectTimesheetWeekResolvers<ContextType>;
  ProjectTimesheets?: ProjectTimesheetsResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RegularizationBalance?: RegularizationBalanceResolvers<ContextType>;
  RegularizationEntry?: RegularizationEntryResolvers<ContextType>;
  RegularizationPage?: RegularizationPageResolvers<ContextType>;
  RegularizationRequest?: RegularizationRequestResolvers<ContextType>;
  RejectedTimesheet?: RejectedTimesheetResolvers<ContextType>;
  RejectedTimesheetPage?: RejectedTimesheetPageResolvers<ContextType>;
  SalaryComponent?: SalaryComponentResolvers<ContextType>;
  SalaryRevision?: SalaryRevisionResolvers<ContextType>;
  Shift?: ShiftResolvers<ContextType>;
  StatutoryInfo?: StatutoryInfoResolvers<ContextType>;
  StoredDocument?: StoredDocumentResolvers<ContextType>;
  StoredDocumentDownload?: StoredDocumentDownloadResolvers<ContextType>;
  StoredDocumentUpload?: StoredDocumentUploadResolvers<ContextType>;
  SuccessMetric?: SuccessMetricResolvers<ContextType>;
  TaskRef?: TaskRefResolvers<ContextType>;
  TaskTime?: TaskTimeResolvers<ContextType>;
  Team?: TeamResolvers<ContextType>;
  TeamPage?: TeamPageResolvers<ContextType>;
  TeamTimesheetPage?: TeamTimesheetPageResolvers<ContextType>;
  TeamTimesheetRow?: TeamTimesheetRowResolvers<ContextType>;
  TimeSummary?: TimeSummaryResolvers<ContextType>;
  TimeSummaryWeek?: TimeSummaryWeekResolvers<ContextType>;
  Timesheet?: TimesheetResolvers<ContextType>;
  TimesheetActivityItem?: TimesheetActivityItemResolvers<ContextType>;
  TimesheetApproval?: TimesheetApprovalResolvers<ContextType>;
  TimesheetApprovalPage?: TimesheetApprovalPageResolvers<ContextType>;
  TimesheetDay?: TimesheetDayResolvers<ContextType>;
  TimesheetEntry?: TimesheetEntryResolvers<ContextType>;
  TimesheetRow?: TimesheetRowResolvers<ContextType>;
  TimesheetTotals?: TimesheetTotalsResolvers<ContextType>;
  User?: UserResolvers<ContextType>;
};

