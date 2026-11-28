import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../shared/api-errors.decorator';
import { BookingsService } from './bookings.service';
import { BookSeatsDto } from './dto/book-seats.dto';
import { Booking, SeatStatus } from './entities/booking.entity';

const uuid = new ParseUUIDPipe({ version: '4' });

@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('bookings')
  @ApiResponse({ status: 200, type: [Booking] })
  all(): Booking[] {
    return this.bookings.all();
  }

  @Delete('bookings/:id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Бронювання скасовано' })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Бронювання не знайдено' })
  cancel(@Param('id', uuid) id: string): void {
    this.bookings.cancel(id);
  }

  @Post('showings/:id/bookings')
  @ApiParam({ name: 'id', description: 'UUID сеансу' })
  @ApiResponse({ status: 201, type: Booking })
  @ApiErrors({
    400: 'Порожній список, повтор місця або місця немає в залі',
    404: 'Сеанс не знайдено',
    409: 'Місце вже заброньоване, нічого не збережено',
  })
  book(@Param('id', uuid) id: string, @Body() body: BookSeatsDto): Booking {
    return this.bookings.book(id, body);
  }

  @Get('showings/:id/bookings')
  @ApiParam({ name: 'id', description: 'UUID сеансу' })
  @ApiResponse({ status: 200, type: [Booking] })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Сеанс не знайдено' })
  ofShowing(@Param('id', uuid) id: string): Booking[] {
    return this.bookings.ofShowing(id);
  }

  @Get('showings/:id/seats')
  @ApiParam({ name: 'id', description: 'UUID сеансу' })
  @ApiResponse({ status: 200, type: [SeatStatus] })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Сеанс не знайдено' })
  seatPlan(@Param('id', uuid) id: string): SeatStatus[] {
    return this.bookings.seatPlan(id);
  }
}
