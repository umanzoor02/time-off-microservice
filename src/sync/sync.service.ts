import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { BalancesService } from '../balances/balances.service';
import { HcmUnavailableError } from '../hcm/errors/hcm.errors';
import { HcmService } from '../hcm/hcm.service';

@Injectable()
export class SyncService {
  constructor(
    private readonly balancesService: BalancesService,
    private readonly hcmService: HcmService,
  ) {}

  async syncFromHcm(): Promise<{ syncedCount: number }> {
    try {
      const balances = await this.hcmService.listBalances();
      await this.balancesService.upsertCacheEntries(balances);

      return {
        syncedCount: balances.length,
      };
    } catch (error) {
      if (error instanceof HcmUnavailableError) {
        throw new ServiceUnavailableException(error.message);
      }

      throw error;
    }
  }
}
