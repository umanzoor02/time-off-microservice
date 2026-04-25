import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Balance } from '../src/balances/entities/balance.entity';
import { BalancesModule } from '../src/balances/balances.module';
import { BalancesService } from '../src/balances/balances.service';
import { CommonModule } from '../src/common/common.module';
import { TimeOffStatus } from '../src/common/enums/time-off-status.enum';
import { Employee } from '../src/employees/entities/employee.entity';
import { EmployeesModule } from '../src/employees/employees.module';
import { HcmUnavailableError } from '../src/hcm/errors/hcm.errors';
import { HcmModule } from '../src/hcm/hcm.module';
import { HcmService } from '../src/hcm/hcm.service';
import { SyncModule } from '../src/sync/sync.module';
import { SyncService } from '../src/sync/sync.service';
import { TimeOffRequest } from '../src/time-off/entities/time-off-request.entity';
import { TimeOffModule } from '../src/time-off/time-off.module';
import { TimeOffService } from '../src/time-off/time-off.service';

describe('TimeOffService', () => {
  let testingModule: TestingModule;
  let timeOffService: TimeOffService;
  let syncService: SyncService;
  let hcmService: HcmService;
  let balanceRepository: Repository<Balance>;
  let employeeRepository: Repository<Employee>;
  let requestRepository: Repository<TimeOffRequest>;

  beforeEach(async () => {
    testingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          dropSchema: true,
          autoLoadEntities: true,
          synchronize: true,
        }),
        CommonModule,
        EmployeesModule,
        BalancesModule,
        HcmModule,
        TimeOffModule,
        SyncModule,
      ],
    }).compile();

    timeOffService = testingModule.get(TimeOffService);
    syncService = testingModule.get(SyncService);
    hcmService = testingModule.get(HcmService);
    balanceRepository = testingModule.get(getRepositoryToken(Balance));
    employeeRepository = testingModule.get(getRepositoryToken(Employee));
    requestRepository = testingModule.get(getRepositoryToken(TimeOffRequest));

    hcmService.setFailureRate(0);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await testingModule.close();
  });

  it('approves a request and updates the local cache', async () => {
    const employee = await employeeRepository.save(
      employeeRepository.create({ name: 'Alex Jones' }),
    );
    const now = new Date();

    await balanceRepository.save(
      balanceRepository.create({
        employeeId: employee.id,
        locationId: 'PK-KHI',
        totalDays: 15,
        availableDays: 10,
        lastSyncedAt: now,
      }),
    );

    await hcmService.seedBalances([
      {
        employeeId: employee.id,
        locationId: 'PK-KHI',
        totalDays: 15,
        availableDays: 10,
        lastSyncedAt: now,
      },
    ]);

    const request = await timeOffService.createRequest({
      employeeId: employee.id,
      daysRequested: 3,
    });

    const approved = await timeOffService.approveRequest(request.id);
    const updatedBalance = await balanceRepository.findOneByOrFail({
      employeeId: employee.id,
      locationId: 'PK-KHI',
    });

    expect(approved.status).toBe(TimeOffStatus.Approved);
    expect(updatedBalance.availableDays).toBe(7);
  });

  it('rejects approval when HCM balance is insufficient', async () => {
    const employee = await employeeRepository.save(
      employeeRepository.create({ name: 'Mina Patel' }),
    );
    const now = new Date();

    await balanceRepository.save(
      balanceRepository.create({
        employeeId: employee.id,
        locationId: 'PK-LHE',
        totalDays: 12,
        availableDays: 8,
        lastSyncedAt: now,
      }),
    );

    await hcmService.seedBalances([
      {
        employeeId: employee.id,
        locationId: 'PK-LHE',
        totalDays: 12,
        availableDays: 2,
        lastSyncedAt: now,
      },
    ]);

    const request = await timeOffService.createRequest({
      employeeId: employee.id,
      daysRequested: 5,
    });

    const rejected = await timeOffService.approveRequest(request.id);
    const updatedBalance = await balanceRepository.findOneByOrFail({
      employeeId: employee.id,
      locationId: 'PK-LHE',
    });

    expect(rejected.status).toBe(TimeOffStatus.Rejected);
    expect(updatedBalance.availableDays).toBe(2);
  });

  it('keeps the request pending when HCM is unavailable during approval', async () => {
    const employee = await employeeRepository.save(
      employeeRepository.create({ name: 'Noah Tan' }),
    );
    const now = new Date();

    await balanceRepository.save(
      balanceRepository.create({
        employeeId: employee.id,
        locationId: 'PK-ISB',
        totalDays: 20,
        availableDays: 11,
        lastSyncedAt: now,
      }),
    );

    await hcmService.seedBalances([
      {
        employeeId: employee.id,
        locationId: 'PK-ISB',
        totalDays: 20,
        availableDays: 11,
        lastSyncedAt: now,
      },
    ]);

    const request = await timeOffService.createRequest({
      employeeId: employee.id,
      daysRequested: 4,
    });

    jest
      .spyOn(hcmService, 'deductBalance')
      .mockRejectedValue(new HcmUnavailableError('HCM is unavailable.'));

    await expect(timeOffService.approveRequest(request.id)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    const unchangedRequest = await requestRepository.findOneByOrFail({ id: request.id });
    const unchangedBalance = await balanceRepository.findOneByOrFail({
      employeeId: employee.id,
      locationId: 'PK-ISB',
    });

    expect(unchangedRequest.status).toBe(TimeOffStatus.Pending);
    expect(unchangedBalance.availableDays).toBe(11);
  });

  it('syncs local balances from the HCM source of truth', async () => {
    const employee = await employeeRepository.save(
      employeeRepository.create({ name: 'Jules Harper' }),
    );

    await balanceRepository.save(
      balanceRepository.create({
        employeeId: employee.id,
        locationId: 'PK-KHI',
        totalDays: 25,
        availableDays: 6,
        lastSyncedAt: new Date('2025-01-01T00:00:00.000Z'),
      }),
    );

    await hcmService.seedBalances([
      {
        employeeId: employee.id,
        locationId: 'PK-KHI',
        totalDays: 25,
        availableDays: 13,
        lastSyncedAt: new Date('2025-02-01T00:00:00.000Z'),
      },
    ]);

    const result = await syncService.syncFromHcm();
    const updatedBalance = await balanceRepository.findOneByOrFail({
      employeeId: employee.id,
      locationId: 'PK-KHI',
    });

    expect(result.syncedCount).toBe(1);
    expect(updatedBalance.availableDays).toBe(13);
    expect(updatedBalance.lastSyncedAt.toISOString()).toBe(
      '2025-02-01T00:00:00.000Z',
    );
  });

  it('prevents duplicate pending requests', async () => {
    const employee = await employeeRepository.save(
      employeeRepository.create({ name: 'Chris Ford' }),
    );

    await timeOffService.createRequest({
      employeeId: employee.id,
      daysRequested: 2,
    });

    await expect(
      timeOffService.createRequest({
        employeeId: employee.id,
        daysRequested: 2,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
