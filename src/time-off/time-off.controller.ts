import { Body, Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';
import { TimeOffRequest } from './entities/time-off-request.entity';
import { TimeOffService } from './time-off.service';

@Controller('request')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Post()
  async createRequest(
    @Body() createRequestDto: CreateTimeOffRequestDto,
  ): Promise<TimeOffRequest> {
    return this.timeOffService.createRequest(createRequestDto);
  }

  @Post(':id/approve')
  async approveRequest(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<TimeOffRequest> {
    return this.timeOffService.approveRequest(id);
  }

  @Post(':id/reject')
  async rejectRequest(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<TimeOffRequest> {
    return this.timeOffService.rejectRequest(id);
  }
}
