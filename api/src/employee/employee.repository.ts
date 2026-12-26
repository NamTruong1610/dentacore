import { TransactionHost } from "@nestjs-cls/transactional";
import { TransactionalAdapterPrisma } from "@nestjs-cls/transactional-adapter-prisma";
import { Injectable } from "@nestjs/common";
import { ActiveStatus, InviteStatus } from "../generated/prisma/enums.js";
import { isUniqueViolation } from "../prisma/prisma-errors.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateEmployeeDto } from "./dto/create-employee.dto.js";
import { EmailInUseError } from "./employee.errors.js";


@Injectable()
export class EmployeeRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>) { }

  async createUninvitedEmployee(createEmployeeDto: CreateEmployeeDto) {
    try {
      return await this.txHost.tx.employee.create({
        data: {
          nationalId: createEmployeeDto.nationalId,
          firstName: createEmployeeDto.firstName,
          middleName: createEmployeeDto.middleName,
          lastName: createEmployeeDto.lastName,
          primaryEmail: createEmployeeDto.primaryEmail,
          employeeNumber: createEmployeeDto.employeeNumber
        },
        select: {
          id: true,
          firstName: true,
          middleName: true,
          lastName: true,
          primaryEmail: true,
          inviteStatus: true,
        }
      })
    } catch (error) {
      if (isUniqueViolation(error, 'Employee_primaryEmail_key')) throw new EmailInUseError();
      throw error;
    }


  }

  async savePasswordHash(id: string, passwordHash: string) {
    const { count } = await this.txHost.tx.employee.updateMany({
      where: {
        id,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.INACTIVE,
        deletedAt: null
      },
      data: {
        passwordHash,
        activeStatus: ActiveStatus.ACTIVE,
      }
    })
    return count === 1
  }

  async updateNewPassword(id: string, passwordHash: string) {
    const { count } = await this.txHost.tx.employee.updateMany({
      where: {
        id,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE,
        deletedAt: null
      },
      data: {
        passwordHash,
      }
    })
    return count === 1
  }


  // Check if the email is valid: Found at least one employee with matching primary email or secondary email in emal list who's not deleted and not yet invited
  async findUninvitedByEmail(email: string) {
    return await this.txHost.tx.employee.findFirst({
      select: { id: true, employeeNumber: true },
      where: {
        primaryEmail: email,
        deletedAt: null,
        inviteStatus: InviteStatus.UNINVITED,
      },
    });
  }

  async findInvitable(id: string) {
    return await this.txHost.tx.employee.findFirst({
      where: { id, inviteStatus: InviteStatus.INVITED, activeStatus: ActiveStatus.INACTIVE, deletedAt: null },
      select: {
        primaryEmail: true,
        id: true,
        employeeNumber: true
      }
    });
  }

  async findActiveEmployeeByNumber(employeeNumber: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
        passwordHash: true,
      },
      where: {
        employeeNumber,
        deletedAt: null,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE
      }
    })
  }

  async findPasswordResettableByEmployeeNumber(employeeNumber: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
        primaryEmail: true
      },
      where: {
        employeeNumber,
        deletedAt: null,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE
      }
    })
  }

  async findActiveEmployeeById(employeeId: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
        primaryEmail: true
      },
      where: {
        id: employeeId,
        deletedAt: null,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE
      }
    })
  }

  async findActiveEmployeeWithNationalById(employeeId: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
        nationalId: true
      },
      where: {
        id: employeeId,
        deletedAt: null,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE
      }
    })
  }

  async findActiveEmployeeByIdWithPassword(employeeId: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
        primaryEmail: true,
        passwordHash: true
      },
      where: {
        id: employeeId,
        deletedAt: null,
        inviteStatus: InviteStatus.INVITED,
        activeStatus: ActiveStatus.ACTIVE
      }
    })
  }

  async findActiveEmployeeWithActiveTokens(employeeId: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        _count: {
          select: {
            inviteTokens: {
              where: {
                consumedAt: null,
                revokedAt: null,
                expiresAt: {
                  gt: new Date()
                }
              }
            },
            passwordResetTokens: {
              where: {
                consumedAt: null,
                revokedAt: null,
                expiresAt: {
                  gt: new Date()
                }
              }
            }
          },
        },
        id: true,
        primaryEmail: true
      },
      where: {
        id: employeeId,
        deletedAt: null,
      }
    })
  }

  async lockForUpdate(id: string) {
    const rows = await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Employee" WHERE id = ${id} FOR UPDATE
  `
    return rows.length === 1
  }

  async lockForShare(id: string) {
    const rows = await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Employee" WHERE id = ${id} FOR SHARE
  `
    return rows.length === 1
  }

  async markInvited(id: string) {
    const { count } = await this.txHost.tx.employee.updateMany({
      where: { id, inviteStatus: InviteStatus.UNINVITED, deletedAt: null },
      data: { inviteStatus: InviteStatus.INVITED },
    });
    return count === 1;
  }

  async updateNewEmail(id: string, oldEmail: string, newEmail: string) {
    try {
      const { count } = await this.txHost.tx.employee.updateMany({
        where: {
          id,
          primaryEmail: oldEmail,
          deletedAt: null,
        },
        data: {
          primaryEmail: newEmail
        }
      })
      return count === 1
    } catch (error) {
      if (isUniqueViolation(error, 'Employee_primaryEmail_key')) throw new EmailInUseError();
      throw error;
    }

  }

  async deactivateEmployeeById(id: string) {
    const { count } = await this.txHost.tx.employee.updateMany({
      data: {
        activeStatus: ActiveStatus.DEACTIVATED
      },
      where: {
        id,
        activeStatus: ActiveStatus.ACTIVE,
        deletedAt: null
      }
    })
    return count === 1
  }

  async reactivateEmployeeById(id: string) {
    const { count } = await this.txHost.tx.employee.updateMany({
      data: {
        activeStatus: ActiveStatus.ACTIVE
      },
      where: {
        id,
        activeStatus: ActiveStatus.DEACTIVATED,
        deletedAt: null
      }
    })
    return count === 1
  }
}