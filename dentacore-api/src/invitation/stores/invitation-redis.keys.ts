export const InvitationRedisKeys = { 
  activationKey: (inviteTokenHash: string) => `invitation:activation:${inviteTokenHash}`,
  activationAttempts: (inviteTokenHash: string) => `invitation:activation:${inviteTokenHash}:attempts`
} as const

export const InvitationCounterTtl = {
  activation: 15 * 60,
  attempt: 15 * 60
} as const