import { Injectable } from '@nestjs/common';

import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { EmployeeRepository } from './employee.repository.js';


@Injectable()
export class EmployeeService {
  constructor(
    private readonly employeeRepo: EmployeeRepository
  ) { }

  async createUninvitedEmployee(createEmployeeDto: CreateEmployeeDto) {
    await this.employeeRepo.createUninvitedEmployee(createEmployeeDto);
  }

  async findUninvitedByEmail(email: string) {
    return await this.employeeRepo.findUninvitedByEmail(email)
  }

  async findInvitable(id: string) {
    return await this.employeeRepo.findInvitable(id)
  }

  async findActiveByEmployeeNo(employeeNo: string) {
    return await this.employeeRepo.findActiveEmployeeByNumber(employeeNo)
  }

  async findPasswordResettable(employeeNo: string) {
    return await this.employeeRepo.findPasswordResettableByEmployeeNumber(employeeNo)
  }

  async findActiveByEmployeeId(employeeId: string) {
    return await this.employeeRepo.findActiveEmployeeById(employeeId)
  }

  async findActiveWithNationalId(employeeId: string) {
    return await this.employeeRepo.findActiveEmployeeWithNationalById(employeeId)
  }

  async findActiveEmployeeWithPassword(employeeId: string) {
    return await this.employeeRepo.findActiveEmployeeByIdWithPassword(employeeId)
  }

  async lockForUpdate(id: string) {
    return await this.employeeRepo.lockForUpdate(id)
  }

  async lockForShare(id: string) {
    return await this.employeeRepo.lockForShare(id)
  }

  async markInvited(id: string) {
    return await this.employeeRepo.markInvited(id)
  }

  async activateWithPasswordHash(id: string, passwordHash: string) {
    return await this.employeeRepo.savePasswordHash(id, passwordHash)
  }

  async saveNewPassword(id: string, passwordHash: string) {
    return await this.employeeRepo.updateNewPassword(id, passwordHash)
  }

  async changePrimaryEmail(id: string, oldEmail: string, newEmail: string) {
    return await this.employeeRepo.updateNewEmail(id, oldEmail, newEmail)
  }

  async findActiveWithTokens(id: string) {
    return await this.employeeRepo.findActiveEmployeeWithActiveTokens(id)
  }

  async deactivateAccount(employeeId: string) {
    return this.employeeRepo.deactivateEmployeeById(employeeId)
  }

  async reactivateAccount(employeeId: string) {
    return this.employeeRepo.reactivateEmployeeById(employeeId)
  }
}
