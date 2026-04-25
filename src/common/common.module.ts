import { Global, Module } from '@nestjs/common';
import { LockManagerService } from './services/lock-manager.service';

@Global()
@Module({
  providers: [LockManagerService],
  exports: [LockManagerService],
})
export class CommonModule {}
