export const AdminRedisKeys = { 
  emailChangeKey: (employeeId: string) => `admin:email-change:${employeeId}`
} as const

export const AdminRedisTtl = {
  emailChange: 60 * 60,
} as const