import { Injectable, NotFoundException } from '@nestjs/common';
import { LockManagerService } from '../common/services/lock-manager.service';
import {
  HcmInsufficientBalanceError,
  HcmUnavailableError,
} from './errors/hcm.errors';
import { HcmBalanceRecord } from './hcm.types';

@Injectable()
export class HcmService {
  private readonly balances = new Map<string, HcmBalanceRecord>();
  private failureRate = 0.2;

  constructor(private readonly lockManager: LockManagerService) {}

  setFailureRate(failureRate: number): void {
    this.failureRate = Math.max(0, Math.min(1, failureRate));
  }

  async seedBalances(records: HcmBalanceRecord[]): Promise<void> {
    this.balances.clear();

    for (const record of records) {
      this.balances.set(this.buildKey(record.employeeId, record.locationId), {
        ...record,
        lastSyncedAt: new Date(record.lastSyncedAt),
      });
    }
  }

  async listBalances(): Promise<HcmBalanceRecord[]> {
    await this.maybeFail('list balances');
    return Array.from(this.balances.values()).map((balance) =>
      this.cloneBalance(balance),
    );
  }

  async listBalancesForEmployee(employeeId: number): Promise<HcmBalanceRecord[]> {
    await this.maybeFail('list employee balances');

    return Array.from(this.balances.values())
      .filter((balance) => balance.employeeId === employeeId)
      .map((balance) => this.cloneBalance(balance));
  }

  async getBalance(
    employeeId: number,
    locationId: string,
  ): Promise<HcmBalanceRecord> {
    await this.maybeFail('get balance');

    const balance = this.balances.get(this.buildKey(employeeId, locationId));

    if (!balance) {
      throw new NotFoundException(
        `No HCM balance exists for employee ${employeeId} at ${locationId}.`,
      );
    }

    return this.cloneBalance(balance);
  }

  async deductBalance(
    employeeId: number,
    locationId: string,
    daysRequested: number,
  ): Promise<HcmBalanceRecord> {
    await this.maybeFail('deduct balance');

    return this.lockManager.runExclusive(
      `hcm:${this.buildKey(employeeId, locationId)}`,
      async () => {
        const key = this.buildKey(employeeId, locationId);
        const balance = this.balances.get(key);

        if (!balance) {
          throw new NotFoundException(
            `No HCM balance exists for employee ${employeeId} at ${locationId}.`,
          );
        }

        if (balance.availableDays < daysRequested) {
          throw new HcmInsufficientBalanceError(this.cloneBalance(balance));
        }

        const updated: HcmBalanceRecord = {
          ...balance,
          availableDays: Number((balance.availableDays - daysRequested).toFixed(2)),
          lastSyncedAt: new Date(),
        };

        this.balances.set(key, updated);
        return this.cloneBalance(updated);
      },
    );
  }

  private async maybeFail(operation: string): Promise<void> {
    if (Math.random() < this.failureRate) {
      throw new HcmUnavailableError(`HCM failed to ${operation}.`);
    }
  }

  private buildKey(employeeId: number, locationId: string): string {
    return `${employeeId}:${locationId}`;
  }

  private cloneBalance(balance: HcmBalanceRecord): HcmBalanceRecord {
    return {
      ...balance,
      lastSyncedAt: new Date(balance.lastSyncedAt),
    };
  }
}
