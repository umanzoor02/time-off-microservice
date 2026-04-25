import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { BalancesService } from '../balances/balances.service';
import { Balance } from '../balances/entities/balance.entity';
import { TimeOffStatus } from '../common/enums/time-off-status.enum';
import { LockManagerService } from '../common/services/lock-manager.service';
import { EmployeesService } from '../employees/employees.service';
import {
  HcmInsufficientBalanceError,
  HcmUnavailableError,
} from '../hcm/errors/hcm.errors';
import { HcmService } from '../hcm/hcm.service';
import { HcmBalanceRecord } from '../hcm/hcm.types';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';
import { TimeOffRequest } from './entities/time-off-request.entity';

@Injectable()
export class TimeOffService {
  constructor(
    @InjectRepository(TimeOffRequest)
    private readonly requestRepository: Repository<TimeOffRequest>,
    private readonly employeesService: EmployeesService,
    private readonly balancesService: BalancesService,
    private readonly hcmService: HcmService,
    private readonly lockManager: LockManagerService,
    private readonly dataSource: DataSource,
  ) {}

  async createRequest(
    createRequestDto: CreateTimeOffRequestDto,
  ): Promise<TimeOffRequest> {
    const employee = await this.employeesService.findById(createRequestDto.employeeId);

    if (!employee) {
      throw new NotFoundException(
        `Employee ${createRequestDto.employeeId} does not exist.`,
      );
    }

    const duplicatePendingRequest = await this.requestRepository.findOne({
      where: {
        employeeId: createRequestDto.employeeId,
        daysRequested: createRequestDto.daysRequested,
        status: TimeOffStatus.Pending,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (duplicatePendingRequest) {
      throw new ConflictException(
        'A matching pending time-off request already exists.',
      );
    }

    const request = this.requestRepository.create({
      employeeId: createRequestDto.employeeId,
      daysRequested: createRequestDto.daysRequested,
      status: TimeOffStatus.Pending,
    });

    return this.requestRepository.save(request);
  }

  async approveRequest(id: number): Promise<TimeOffRequest> {
    const existingRequest = await this.getRequestOrFail(id);

    return this.lockManager.runExclusive(
      `employee:${existingRequest.employeeId}`,
      async () => {
        const request = await this.getRequestOrFail(id);

        if (request.status !== TimeOffStatus.Pending) {
          throw new ConflictException('Only pending requests can be approved.');
        }

        const cachedBalance = await this.resolveBalanceForEmployee(request.employeeId);
        const authoritativeBalance = await this.getAuthoritativeBalance(
          request.employeeId,
          cachedBalance.locationId,
        );

        if (authoritativeBalance.availableDays < request.daysRequested) {
          await this.markRejectedAndRefreshBalance(id, authoritativeBalance);
          return this.getRequestOrFail(id);
        }

        try {
          const updatedBalance = await this.hcmService.deductBalance(
            request.employeeId,
            authoritativeBalance.locationId,
            request.daysRequested,
          );

          await this.markApprovedAndRefreshBalance(id, updatedBalance);
          return this.getRequestOrFail(id);
        } catch (error) {
          if (error instanceof HcmInsufficientBalanceError) {
            await this.markRejectedAndRefreshBalance(id, error.balance);
            return this.getRequestOrFail(id);
          }

          if (error instanceof HcmUnavailableError) {
            throw new ServiceUnavailableException(error.message);
          }

          throw error;
        }
      },
    );
  }

  async rejectRequest(id: number): Promise<TimeOffRequest> {
    const existingRequest = await this.getRequestOrFail(id);

    return this.lockManager.runExclusive(
      `employee:${existingRequest.employeeId}`,
      async () => {
        const request = await this.getRequestOrFail(id);

        if (request.status !== TimeOffStatus.Pending) {
          throw new ConflictException('Only pending requests can be rejected.');
        }

        await this.requestRepository.update({ id }, { status: TimeOffStatus.Rejected });
        return this.getRequestOrFail(id);
      },
    );
  }

  private async resolveBalanceForEmployee(employeeId: number): Promise<Balance> {
    const cachedBalance =
      await this.balancesService.getPrimaryBalanceForEmployee(employeeId);

    if (cachedBalance) {
      return cachedBalance;
    }

    const authoritativeBalances = await this.listAuthoritativeBalances(employeeId);

    if (authoritativeBalances.length === 0) {
      throw new NotFoundException(`No balance data exists for employee ${employeeId}.`);
    }

    await this.balancesService.upsertCacheEntries(authoritativeBalances);

    const refreshedBalance =
      await this.balancesService.getPrimaryBalanceForEmployee(employeeId);

    if (!refreshedBalance) {
      throw new NotFoundException(`No balance data exists for employee ${employeeId}.`);
    }

    return refreshedBalance;
  }

  private async getAuthoritativeBalance(
    employeeId: number,
    locationId: string,
  ): Promise<HcmBalanceRecord> {
    try {
      return await this.hcmService.getBalance(employeeId, locationId);
    } catch (error) {
      if (error instanceof HcmUnavailableError) {
        throw new ServiceUnavailableException(error.message);
      }

      throw error;
    }
  }

  private async listAuthoritativeBalances(
    employeeId: number,
  ): Promise<HcmBalanceRecord[]> {
    try {
      return await this.hcmService.listBalancesForEmployee(employeeId);
    } catch (error) {
      if (error instanceof HcmUnavailableError) {
        throw new ServiceUnavailableException(error.message);
      }

      throw error;
    }
  }

  private async markApprovedAndRefreshBalance(
    requestId: number,
    balance: HcmBalanceRecord,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.persistBalanceSnapshot(manager, balance);
      await manager.getRepository(TimeOffRequest).update(
        { id: requestId },
        { status: TimeOffStatus.Approved },
      );
    });
  }

  private async markRejectedAndRefreshBalance(
    requestId: number,
    balance: HcmBalanceRecord,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.persistBalanceSnapshot(manager, balance);
      await manager.getRepository(TimeOffRequest).update(
        { id: requestId },
        { status: TimeOffStatus.Rejected },
      );
    });
  }

  private async persistBalanceSnapshot(
    manager: EntityManager,
    balanceSnapshot: HcmBalanceRecord,
  ): Promise<void> {
    const balanceRepository = manager.getRepository(Balance);
    const existingBalance = await balanceRepository.findOneBy({
      employeeId: balanceSnapshot.employeeId,
      locationId: balanceSnapshot.locationId,
    });

    const balance = existingBalance ?? balanceRepository.create();
    balance.employeeId = balanceSnapshot.employeeId;
    balance.locationId = balanceSnapshot.locationId;
    balance.totalDays = balanceSnapshot.totalDays;
    balance.availableDays = balanceSnapshot.availableDays;
    balance.lastSyncedAt = balanceSnapshot.lastSyncedAt;

    await balanceRepository.save(balance);
  }

  private async getRequestOrFail(id: number): Promise<TimeOffRequest> {
    const request = await this.requestRepository.findOneBy({ id });

    if (!request) {
      throw new NotFoundException(`Time-off request ${id} does not exist.`);
    }

    return request;
  }
}
