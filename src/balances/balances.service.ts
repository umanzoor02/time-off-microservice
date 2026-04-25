import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HcmBalanceRecord } from '../hcm/hcm.types';
import { Balance } from './entities/balance.entity';

@Injectable()
export class BalancesService {
  constructor(
    @InjectRepository(Balance)
    private readonly balanceRepository: Repository<Balance>,
  ) {}

  async findAll(): Promise<Balance[]> {
    return this.balanceRepository.find({
      order: {
        employeeId: 'ASC',
        locationId: 'ASC',
      },
    });
  }

  async getBalancesForEmployee(employeeId: number): Promise<Balance[]> {
    return this.balanceRepository.find({
      where: { employeeId },
      order: {
        locationId: 'ASC',
      },
    });
  }

  async getPrimaryBalanceForEmployee(employeeId: number): Promise<Balance | null> {
    return this.balanceRepository.findOne({
      where: { employeeId },
      order: {
        lastSyncedAt: 'DESC',
        locationId: 'ASC',
      },
    });
  }

  async upsertCacheEntries(entries: HcmBalanceRecord[]): Promise<Balance[]> {
    const savedBalances: Balance[] = [];

    for (const entry of entries) {
      const existing = await this.balanceRepository.findOneBy({
        employeeId: entry.employeeId,
        locationId: entry.locationId,
      });

      const balance = existing ?? this.balanceRepository.create();
      balance.employeeId = entry.employeeId;
      balance.locationId = entry.locationId;
      balance.totalDays = entry.totalDays;
      balance.availableDays = entry.availableDays;
      balance.lastSyncedAt = entry.lastSyncedAt;

      savedBalances.push(await this.balanceRepository.save(balance));
    }

    return savedBalances;
  }
}
