import { Injectable, Logger } from '@nestjs/common';
import { Outbox } from '@nestjs/outbox';
import { PasswordHasher } from '../common/crypto/password-hasher.service.js';
import { TokenService } from '../common/crypto/token.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { InvitePasswordSetupDto } from './dto/invite-password-setup.dto.js';
import { InviteTokenValidityDto } from './dto/invite-token-validity.dto.js';

import { MailService } from '../mail/mail.service.js';
import { InviteTokenRepository } from './invite-token.repository.js';

import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { SessionInvalidError } from '../authentication/auth.errors.js';
import { ConcurrentUpdateError } from '../common/errors/concurrent-update.error.js';
import { PasswordsDoNotMatchError } from '../employee/employee.errors.js';
import { EmployeeService } from '../employee/employee.service.js';
import { InvalidOtpError } from '../mfa/mfa.errors.js';
import { MfaService } from '../mfa/mfa.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TOTPVerificationDto } from './dto/totp-verification.dto.js';
import { MAX_ACTIVATION_ATTEMPTS, MAX_INVITE_SENDS } from './invitation.constants.js';
import { EmployeeAlreadyInvitedError, InviteRateLimitedError, InviteTokenInvalidError, MfaSetupExpiredError, NoUninvitedEmployeeError } from './invitation.errors.js';
import { PendingInvitationStore } from './stores/pending-invitation.store.js';

@Injectable()
export class InvitationService {
  private readonly logger = new Logger(InvitationService.name)
  constructor(
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly mfaService: MfaService,
    private readonly mailService: MailService,
    private readonly employeeService: EmployeeService,
    private readonly inviteTokenRepo: InviteTokenRepository,
    private readonly pendingInvitationStore: PendingInvitationStore,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>,
  ) { }

  private INVITE_DURATION: number = 7 * 24 * 60 * 60 * 1000;
  private acceptUrl(rawToken: string) {
    return `http://localhost:3000/invite/accept#token=${rawToken}`
  }

  async inviteEmployee(issuerId: string, email: string) {

    // A repo function returns the number of users with matching primary email or secondary email.
    // If multiple users are found, throws exception because we can't send the invite link to accounts with duplicate email
    // Throws error if no account with matching email is found
    // Mark invte switch the invite status to INVITED
    // Add message to handler and commits or roll back message 

    const inviteAttempts = await this.pendingInvitationStore.registerInviteSend(email)

    if (inviteAttempts > MAX_INVITE_SENDS) {
      if (inviteAttempts === MAX_INVITE_SENDS + 1) {
        this.logger.warn('Invite sending throttled for this email', { issuerId })
      }
      throw new InviteRateLimitedError()
    }

    await this.txHost.withTransaction(
      async () => {
        const employeeRecord = await this.employeeService.findUninvitedByEmail(email)
        if (!employeeRecord) {
          throw new NoUninvitedEmployeeError()
        }
        const invited = await this.employeeService.markInvited(employeeRecord.id)
        if (!invited) throw new EmployeeAlreadyInvitedError()

        const issuerRecord = await this.employeeService.findActiveWithNationalId(issuerId)

        if (!issuerRecord) throw new SessionInvalidError()

        await this.outbox.add(this.txHost.tx, {
          topic: 'employee.invited',
          key: employeeRecord.id,
          payload: {
            employeeId: employeeRecord.id,
            email,
            employeeNumber: employeeRecord.employeeNumber,
            issuerNationalId: issuerRecord.nationalId
          },
        });
      }
    )
    this.outbox.notify();
  }

  async issueInvite(msg: {
    employeeId: string,
    issuerNationalId: string,
    employeeNumber: string
  }) {
    // Before the message is processed, a small window where a staff user deletes the invited user could make that user ineligible for issuance of an invite token in the database and invite email. 
    // findInvitable is a guard that closes such window
    await this.employeeService.lockForShare(msg.employeeId)
    const employee = await this.employeeService.findInvitable(msg.employeeId);
    if (!employee) {
      this.logger.log('Invite email not sent: employee no longer invitable', { employeeId: msg.employeeId });
      return;
    }

    const rawToken = this.tokenService.generate();
    await this.inviteTokenRepo.createInviteToken(employee.id, employee.primaryEmail, this.tokenService.digest(rawToken), new Date(Date.now() + this.INVITE_DURATION), msg.issuerNationalId);
    await this.mailService.sendInvite(employee.primaryEmail, this.acceptUrl(rawToken), employee.employeeNumber);
  }

  // When the user opens the invite link in the email, this function runs first to check if the invte token is valid (not consumed/expired/deleted/revoked or had a user marked INVITED that references it)
  async validateInviteToken(inviteTokenDto: InviteTokenValidityDto) {
    const inviteTokenHash = this.tokenService.digest(inviteTokenDto.inviteToken)
    const inviteTokenRecord = await this.inviteTokenRepo.findActiveInviteToken(inviteTokenHash)

    if (!inviteTokenRecord) {
      throw new InviteTokenInvalidError()
    }

    return { valid: true }

  }

  async setNewPassword(invitePasswordSetupDto: InvitePasswordSetupDto) {
    if (invitePasswordSetupDto.rawPassword !== invitePasswordSetupDto.retypedPassword) {
      throw new PasswordsDoNotMatchError()
    }
    const inviteTokenHash = this.tokenService.digest(invitePasswordSetupDto.inviteToken)
    const inviteTokenRecord = await this.inviteTokenRepo.findActiveInviteToken(inviteTokenHash)

    if (!inviteTokenRecord || !inviteTokenRecord.employeeId) {
      throw new InviteTokenInvalidError()
    }
    const passwordHash = await this.passwordHasher.hash(invitePasswordSetupDto.rawPassword)

    const rawSecret = this.mfaService.createSecret()
    const encryptedSecret = this.mfaService.encryptSecret(inviteTokenRecord.employeeId, rawSecret)

    // At submission, create a pending mfa setup in Redis auth instance: { passwordHash, employeeId, excryptedSecret } keyed by tokenHash for idempotency, and returns the uri (otpauth://...). 
    // If the user submits the form again, the idempotent token hash updates payload with changed password hash or encryption secret. 
    // We pass the employee's email for the 'label' parameter in generateUri(), the email is taken from sentToEmail field in InviteToken schema

    const isSaved = await this.pendingInvitationStore.save(inviteTokenHash, { passwordHash, encryptedSecret, employeeId: inviteTokenRecord.employeeId }, inviteTokenRecord.expiresAt)

    if (!isSaved) throw new InviteTokenInvalidError()

    const otpUri = this.mfaService.buildOtpauthUri(inviteTokenRecord.sentToEmail, rawSecret)

    return { otpauthUri: otpUri };
  }


  async verifyTotp(totpDto: TOTPVerificationDto) {
    const inviteTokenHash = this.tokenService.digest(totpDto.inviteToken)
    const inviteTokenRecord = await this.inviteTokenRepo.findActiveInviteToken(inviteTokenHash)

    if (!inviteTokenRecord) {
      throw new InviteTokenInvalidError()
    }

    const parsedPayload = await this.pendingInvitationStore.get(inviteTokenHash)

    if (!parsedPayload) {
      throw new MfaSetupExpiredError()
    }

    const { passwordHash, encryptedSecret, employeeId } = parsedPayload

    if (employeeId !== inviteTokenRecord.employeeId) {
      this.logger.error('Pending invitation does not match invite token', {
        pendingEmployeeId: employeeId,
        tokenEmployeeId: inviteTokenRecord.employeeId,
      });
      throw new InviteTokenInvalidError()
    }

    const attempts = await this.pendingInvitationStore.registerAttempt(inviteTokenHash, inviteTokenRecord.expiresAt.getTime() - Date.now())
    if (attempts > MAX_ACTIVATION_ATTEMPTS) {
      if (attempts === MAX_ACTIVATION_ATTEMPTS + 1) {
        this.logger.warn('Invite activation blocked: too many attempts', { employeeId })
      }
      await this.pendingInvitationStore.delete(inviteTokenHash)
      throw new MfaSetupExpiredError()
    }

    const { valid, timeStep } = await this.mfaService.verifyEnrollmentOtp(employeeId, encryptedSecret, totpDto.totp)

    if (!valid) {
      throw new InvalidOtpError()
    }

    await this.txHost.withTransaction(async () => {

      // Consume invite token
      const isMatched = await this.inviteTokenRepo.consumeInviteTokenByHash(inviteTokenHash)
      if (!isMatched) throw new InviteTokenInvalidError()

      // Save mfa credentials
      await this.mfaService.saveCredentials(employeeId, encryptedSecret, timeStep)

      // Save password hash and switch to active
      const isSaved = await this.employeeService.activateWithPasswordHash(employeeId, passwordHash)
      if (!isSaved) {
        throw new ConcurrentUpdateError()
      }
    })

    // Delete pending payload from Redis. No outbox the because the invite token is consumed, subsequent access to the invite link will be declined and the Redis payload can time out on its own
    await this.pendingInvitationStore.delete(inviteTokenHash);
  }

  async revokeAllActiveInviteTokens(employeeId: string) {
    return await this.inviteTokenRepo.revokeAllByEmployeeId(employeeId)
  }

}
