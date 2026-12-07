export const EmailRateLimiterKeys = { 
  inviteSendKey: (email: string) => `admin:invite-send:${email}`,
  emailChangeKey: (employeeId: string) => `admin:email-change:${employeeId}`
} as const

export const PasswordResetCounterTtl = {
  invite: 60 * 60,
  emailChange: 60 * 60,
} as const