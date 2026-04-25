import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TimeOffStatus } from '../../common/enums/time-off-status.enum';
import { Employee } from '../../employees/entities/employee.entity';

@Entity('time_off_requests')
export class TimeOffRequest {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  employeeId!: number;

  @Column({ type: 'real' })
  daysRequested!: number;

  @Column({
    type: 'varchar',
    default: TimeOffStatus.Pending,
  })
  status!: TimeOffStatus;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @ManyToOne(() => Employee, (employee) => employee.requests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'employeeId' })
  employee!: Employee;
}
