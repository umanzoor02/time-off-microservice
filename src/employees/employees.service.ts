import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async findAll(): Promise<Employee[]> {
    return this.employeeRepository.find({
      order: {
        id: 'ASC',
      },
    });
  }

  async findById(id: number): Promise<Employee | null> {
    return this.employeeRepository.findOneBy({ id });
  }

  async seedEmployees(names: string[]): Promise<Employee[]> {
    const existing = await this.findAll();

    if (existing.length > 0) {
      return existing;
    }

    const employees = names.map((name) => this.employeeRepository.create({ name }));
    return this.employeeRepository.save(employees);
  }
}
