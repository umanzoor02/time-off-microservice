import { IsNumber, IsPositive } from 'class-validator';

export class CreateTimeOffRequestDto {
  @IsNumber()
  @IsPositive()
  employeeId!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  daysRequested!: number;
}
