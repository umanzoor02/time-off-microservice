import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Balance } from '../../balances/entities/balance.entity';
import { TimeOffRequest } from '../../time-off/entities/time-off-request.entity';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @OneToMany(() => Balance, (balance) => balance.employee)
  balances!: Balance[];

  @OneToMany(() => TimeOffRequest, (request) => request.employee)
  requests!: TimeOffRequest[];
}
