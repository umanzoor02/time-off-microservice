import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { Balance } from './entities/balance.entity';
import { BalancesService } from './balances.service';

@Controller('balance')
export class BalancesController {
  constructor(private readonly balancesService: BalancesService) {}

  @Get(':employeeId')
  async getBalance(
    @Param('employeeId', ParseIntPipe) employeeId: number,
  ): Promise<Balance[]> {
    return this.balancesService.getBalancesForEmployee(employeeId);
  }
}
