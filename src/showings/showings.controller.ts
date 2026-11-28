import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../shared/api-errors.decorator';
import { CreateShowingDto } from './dto/create-showing.dto';
import { ScheduleQueryDto } from './dto/schedule-query.dto';
import { Showing, ShowingCard } from './entities/showing.entity';
import { ShowingsService } from './showings.service';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showings: ShowingsService) {}

  @Post()
  @ApiResponse({ status: 201, type: Showing, description: 'Сеанс у розкладі' })
  @ApiErrors({
    400: 'Немає фільму або залу, startsAt некоректна чи в минулому, price не ціле додатне',
  })
  schedule(@Body() body: CreateShowingDto): Showing {
    return this.showings.schedule(body);
  }

  @Get()
  @ApiResponse({
    status: 200,
    type: [ShowingCard],
    description: 'За часом початку, при рівності за id',
  })
  @ApiErrors({ 400: 'date не у форматі YYYY-MM-DD' })
  timetable(@Query() query: ScheduleQueryDto): ShowingCard[] {
    return this.showings.timetable(query);
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: ShowingCard })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Сеанс не знайдено' })
  details(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): ShowingCard {
    return this.showings.details(id);
  }
}
