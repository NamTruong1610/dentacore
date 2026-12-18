import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, SendMailOptions, Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: Transporter;
  private readonly logger = new Logger(MailService.name)
  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!domain) return '***';
    const visible = local.slice(0, Math.min(2, local.length - 1));
    return `${visible}${'*'.repeat(Math.max(local.length - visible.length, 1))}@${domain}`;
  }

  private async send(kind: string, to: string, mail: Omit<SendMailOptions, 'from' | 'to'>): Promise<void> {
    const info = await this.transporter.sendMail({
      from: this.config.getOrThrow<string>('MAIL_FROM'),
      to,
      ...mail,
    });
    this.logger.log('Email sent', { kind, to: this.maskEmail(to), messageId: info.messageId });
  }

  constructor(private readonly config: ConfigService) {
    this.transporter = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.getOrThrow('SMTP_PORT')),
      secure: config.get('SMTP_SECURE') === 'true',
      auth: {
        user: config.getOrThrow<string>('SMTP_USER'),
        pass: config.getOrThrow<string>('SMTP_PASS'),
      },
    });
  }

  async sendInvite(to: string, inviteUrl: string, employeeNo: string): Promise<void> {
    const name = this.escapeHtml(to);
    const number = this.escapeHtml(employeeNo);
    const url = this.escapeHtml(inviteUrl);
    await this.send('invite', to, {
      subject: 'You have been invited to Dentacore',
      text: [
        `Hi ${to},`,
        '',
        'You have been invited to Dentacore.',
        '',
        `Your employee number is: ${employeeNo}`,
        'You will use it with your password to sign in, so keep it somewhere safe.',
        '',
        `Accept your invite and set up your account: ${inviteUrl}`,
        '',
        'This link expires in 7 days and can only be used once.',
        "If you weren't expecting this email, you can ignore it.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>You have been invited to Dentacore.</p>
        <p>Your employee number is: <strong>${number}</strong><br>
        You will use it with your password to sign in, so keep it somewhere safe.</p>
        <p><a href="${url}">Accept your invite and set up your account</a></p>
        <p>This link expires in 7 days and can only be used once.<br>
        If you weren't expecting this email, you can ignore it.</p>
      `,
    });
  }

  async sendPasswordReset(
    to: string,
    resetUrl: string,
    expiresInMinutes: number,
  ): Promise<void> {
    const name = this.escapeHtml(to);
    const url = this.escapeHtml(resetUrl);
    await this.send('password-reset', to, {
      subject: 'Reset your Dentacore password',
      text: [
        `Hi ${to},`,
        '',
        'We received a request to reset the password for your Dentacore account.',
        '',
        `Reset your password: ${resetUrl}`,
        '',
        `This link expires in ${expiresInMinutes} minutes and can only be used once.`,
        "If you didn't request this, you can ignore this email. Your password won't change.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>We received a request to reset the password for your Dentacore account.</p>
        <p><a href="${url}">Reset your password</a></p>
        <p>This link expires in ${expiresInMinutes} minutes and can only be used once.<br>
        If you didn't request this, you can ignore this email. Your password won't change.</p>
      `,
    });
  }

  async sendPasswordResetSuccess(to: string) {
    const name = this.escapeHtml(to);
    await this.send('password-reset-success', to, {
      subject: 'Your Dentacore password was changed',
      text: [
        `Hi ${to},`,
        '',
        'The password for your Dentacore account was just changed.',
        'For your security, you have been signed out on all devices.',
        '',
        'If you made this change, no further action is needed.',
        "If you didn't, contact your clinic administrator immediately so they can lock your account.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>The password for your Dentacore account was just changed.<br>
        For your security, you have been signed out on all devices.</p>
        <p>If you made this change, no further action is needed.<br>
        If you didn't, <strong>contact your clinic administrator immediately</strong> so they can lock your account.</p>
      `,
    });
  }

  async sendPasswordChanged(to: string): Promise<void> {
    const name = this.escapeHtml(to);
    await this.send('password-changed', to, {
      subject: 'Your Dentacore password was changed',
      text: [
        `Hi ${to},`,
        '',
        'The password for your Dentacore account was just changed from your account settings.',
        'For your security, you have been signed out on all other devices.',
        '',
        'If you made this change, no further action is needed.',
        "If you didn't, contact your clinic administrator immediately so they can lock your account.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>The password for your Dentacore account was just changed from your account settings.<br>
        For your security, you have been signed out on all other devices.</p>
        <p>If you made this change, no further action is needed.<br>
        If you didn't, <strong>contact your clinic administrator immediately</strong> so they can lock your account.</p>
      `,
    });
  }

  async sendEmailChangedToOldAddress(to: string, newEmail: string): Promise<void> {
    const name = this.escapeHtml(to);
    const masked = this.maskEmail(newEmail);
    const maskedHtml = this.escapeHtml(masked);
    await this.send('email-changed-old-address', to, {
      subject: 'The email address on your Dentacore account was changed',
      text: [
        `Hi ${to},`,
        '',
        `Your clinic administrator changed the email address on your Dentacore account to ${masked}.`,
        'From now on, account emails such as password-reset links will go to the new address, not this one.',
        '',
        'If you asked for this change, no further action is needed.',
        "If you didn't, contact your clinic administrator immediately.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>Your clinic administrator changed the email address on your Dentacore account to <strong>${maskedHtml}</strong>.<br>
        From now on, account emails such as password-reset links will go to the new address, not this one.</p>
        <p>If you asked for this change, no further action is needed.<br>
        If you didn't, <strong>contact your clinic administrator immediately</strong>.</p>
      `,
    });
  }

  async sendEmailChangedToNewAddress(to: string): Promise<void> {
    const name = this.escapeHtml(to);
    await this.send('email-changed-new-address', to, {
      subject: 'This is now the email address for your Dentacore account',
      text: [
        `Hi ${to},`,
        '',
        'Your clinic administrator set this address as the email for your Dentacore account.',
        'Account emails such as password-reset links will be sent here from now on.',
        '',
        'Your password, authenticator app and employee number have not changed.',
        "If you don't work at this clinic or weren't expecting this, contact the clinic administrator.",
      ].join('\n'),
      html: `
        <p>Hi ${name},</p>
        <p>Your clinic administrator set this address as the email for your Dentacore account.<br>
        Account emails such as password-reset links will be sent here from now on.</p>
        <p>Your password, authenticator app and employee number have not changed.<br>
        If you don't work at this clinic or weren't expecting this, contact the clinic administrator.</p>
      `,
    });
  }
}