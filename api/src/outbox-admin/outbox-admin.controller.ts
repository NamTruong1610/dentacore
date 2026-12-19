import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { OutboxDeadLetters } from '@nestjs/outbox';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';

// Dead letters hold message payloads (employee emails, the inviting admin's national ID), and requeueing
// re-sends emails, so both endpoints need their own permission rather than the employee-management ones.
@Controller('admin/outbox')
export class OutboxAdminController {
  constructor(private readonly outboxDeadLetters: OutboxDeadLetters) {}

  @RequirePermission('READ', 'OUTBOX')
  @Get('dead-letters')
  list(@Query('topic') topic?: string) {
    return this.outboxDeadLetters.list({ topic });
  }

  @RequirePermission('UPDATE', 'OUTBOX')
  @Post('dead-letters/:id/requeue')
  @HttpCode(HttpStatus.OK)
  async requeue(@Param('id', ParseUUIDPipe) id: string) {
    return { requeued: await this.outboxDeadLetters.requeue(id) };
  }
}