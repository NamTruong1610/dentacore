export const InvitationRedisKeys = { 
  activationKey: (inviteTokenHash: string) => `invitation:activation:${inviteTokenHash}`,
  activationAttempts: (inviteTokenHash: string) => `invitation:activation:${inviteTokenHash}:attempts`,
  inviteSendKey: (email: string) => `invitation:invite-send:${email}`,
} as const

export const InvitationRedisTtl = {
  activation: 15 * 60,
  attempt: 15 * 60,
  invite: 60 * 60,
} as const
