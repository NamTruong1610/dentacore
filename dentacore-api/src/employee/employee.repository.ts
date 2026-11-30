import { TransactionHost } from "@nestjs-cls/transactional";
import { TransactionalAdapterPrisma } from "@nestjs-cls/transactional-adapter-prisma";
import { ConflictException, Injectable } from "@nestjs/common";
import { ActiveStatus, InviteStatus } from "../generated/prisma/enums.js";
import { CreateEmployeeDto } from "./dto/create-employee.dto.js";
import { Prisma } from "../generated/prisma/client.js";


@Injectable()
export class EmployeeRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) { }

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
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // The .code property can be accessed in a type-safe manner
        if (error.code === "P2002") {
          const fields = (error.meta?.target as string[])?.join(', ');
          throw new ConflictException(`A record with this ${fields} already exists`);
        }
      }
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
                  gt: Date.now()
                }
              }
            },
            passwordResetTokens: {
              where: {
                consumedAt: null,
                revokedAt: null,
                expiresAt: {
                  gt: Date.now()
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

  async findActiveEmployeeByEmail(primaryEmail: string) {
    return await this.txHost.tx.employee.findFirst({
      select: {
        id: true,
      },
      where: {
        primaryEmail,
        deletedAt: null,
        activeStatus: ActiveStatus.ACTIVE,
        inviteStatus: InviteStatus.INVITED
      }
    })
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
          inviteStatus: InviteStatus.INVITED
        },
        data: {
          primaryEmail: newEmail
        }
      })
      return count === 1
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // The .code property can be accessed in a type-safe manner
        if (error.code === "P2002") {
          const fields = (error.meta?.target as string[])?.join(', ');
          throw new ConflictException(`Email ${newEmail} already in use`);
        }
      }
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