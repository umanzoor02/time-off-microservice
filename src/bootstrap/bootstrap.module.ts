import { Module } from '@nestjs/common';
import { BalancesModule } from '../balances/balances.module';
import { EmployeesModule } from '../employees/employees.module';
import { HcmModule } from '../hcm/hcm.module';
import { BootstrapService } from './bootstrap.service';

@Module({
  imports: [EmployeesModule, BalancesModule, HcmModule],
  providers: [BootstrapService],
})
export class BootstrapModule {}
