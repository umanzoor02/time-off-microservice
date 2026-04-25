import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { BalancesModule } from './balances/balances.module';
import { BootstrapModule } from './bootstrap/bootstrap.module';
import { CommonModule } from './common/common.module';
import { EmployeesModule } from './employees/employees.module';
import { HcmModule } from './hcm/hcm.module';
import { SyncModule } from './sync/sync.module';
import { TimeOffModule } from './time-off/time-off.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: join(process.cwd(), 'readyon-timeoff.sqlite'),
      autoLoadEntities: true,
      synchronize: true,
    }),
    CommonModule,
    EmployeesModule,
    BalancesModule,
    HcmModule,
    TimeOffModule,
    SyncModule,
    BootstrapModule,
  ],
})
export class AppModule {}
