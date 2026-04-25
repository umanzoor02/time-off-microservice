import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Employee } from '../../employees/entities/employee.entity';

@Entity('balances')
@Index(['employeeId', 'locationId'], { unique: true })
export class Balance {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  employeeId!: number;

  @Column()
  locationId!: string;

  @Column({ type: 'real' })
  totalDays!: number;

  @Column({ type: 'real' })
  availableDays!: number;

  @Column({ type: 'datetime' })
  lastSyncedAt!: Date;

  @ManyToOne(() => Employee, (employee) => employee.balances, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'employeeId' })
  employee!: Employee;
}
