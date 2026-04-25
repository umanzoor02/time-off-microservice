import { Injectable, OnModuleInit } from '@nestjs/common';
import { BalancesService } from '../balances/balances.service';
import { EmployeesService } from '../employees/employees.service';
import { HcmService } from '../hcm/hcm.service';

@Injectable()
export class BootstrapService implements OnModuleInit {
  constructor(
    private readonly employeesService: EmployeesService,
    private readonly balancesService: BalancesService,
    private readonly hcmService: HcmService,
  ) {}

  async onModuleInit(): Promise<void> {
    const employees = await this.employeesService.seedEmployees([
      'Amina Khan',
      'Bilal Ahmed',
      'Sara Noor',
    ]);

    let balances = await this.balancesService.findAll();

    if (balances.length === 0) {
      const now = new Date();

      balances = await this.balancesService.upsertCacheEntries([
        {
          employeeId: employees[0].id,
          locationId: 'PK-KHI',
          totalDays: 20,
          availableDays: 14,
          lastSyncedAt: now,
        },
        {
          employeeId: employees[1].id,
          locationId: 'PK-LHE',
          totalDays: 18,
          availableDays: 9,
          lastSyncedAt: now,
        },
        {
          employeeId: employees[2].id,
          locationId: 'PK-ISB',
          totalDays: 22,
          availableDays: 16,
          lastSyncedAt: now,
        },
      ]);
    }

    await this.hcmService.seedBalances(
      balances.map((balance) => ({
        employeeId: balance.employeeId,
        locationId: balance.locationId,
        totalDays: balance.totalDays,
        availableDays: balance.availableDays,
        lastSyncedAt: balance.lastSyncedAt,
      })),
    );
  }
}
