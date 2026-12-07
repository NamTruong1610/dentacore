export const PasswordResetCounterKeys = { 
  counterKey: (tokenHash: string) => `password-reset:token:${tokenHash}:attempts`,
  counterMinute: (employeeNumber: string) => `password-reset:request:${employeeNumber}:minute`,
  counterHour: (employeeNumber: string) => `password-reset:request:${employeeNumber}:hour`
} as const

export const PasswordResetCounterTtl = {
  attempt: 15 * 60,
  counterMin: 60,
  counterHr: 60 * 60
} as const