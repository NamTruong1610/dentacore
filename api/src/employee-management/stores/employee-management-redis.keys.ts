export const EmployeeManagementRedisKeys = { 
  emailChangeKey: (employeeId: string) => `admin:email-change:${employeeId}`
} as const

export const EmployeeManagementRedisTtl = {
  emailChange: 60 * 60,
} as const