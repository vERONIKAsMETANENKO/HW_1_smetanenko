import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { HallsService } from '../halls/halls.service';
import {
  Seat,
  fitsHall,
  formatSeats,
  hallSeats,
  seatId,
} from '../shared/seats';
import { BookSeatsDto } from './dto/book-seats.dto';
import { Booking, SeatStatus } from './entities/booking.entity';
import { ShowingsService } from './showings.service';

@Injectable()
export class BookingsService {
  private readonly store: Booking[] = [];

  constructor(
    private readonly showings: ShowingsService,
    private readonly halls: HallsService,
  ) {}

  book(showingId: string, input: BookSeatsDto): Booking {
    const showing = this.showings.require(showingId);
    const hall = this.halls.require(showing.hallId);
    const wanted: Seat[] = input.seats.map((s) => ({
      row: s.row,
      seat: s.seat,
    }));

    const outside = wanted.filter((s) => !fitsHall(hall, s));
    if (outside.length) {
      throw new BadRequestException(
        `Seats ${formatSeats(outside)} do not exist in hall ${hall.rows}x${hall.seatsPerRow}`,
      );
    }

    const busy = this.takenSeatIds(showing.id);
    const clash = wanted.filter((s) => busy.has(seatId(s)));
    if (clash.length) {
      throw new ConflictException(`Seats ${formatSeats(clash)} are taken`);
    }

    const booking = new Booking();
    booking.id = randomUUID();
    booking.showingId = showing.id;
    booking.seats = wanted;
    booking.totalPrice = wanted.length * showing.price;
    this.store.push(booking);
    return booking;
  }

  all(): Booking[] {
    return this.store.slice();
  }

  ofShowing(showingId: string): Booking[] {
    const { id } = this.showings.require(showingId);
    return this.store.filter((b) => b.showingId === id);
  }

  seatPlan(showingId: string): SeatStatus[] {
    const showing = this.showings.require(showingId);
    const busy = this.takenSeatIds(showing.id);
    return hallSeats(this.halls.require(showing.hallId)).map((s) => ({
      row: s.row,
      seat: s.seat,
      isBooked: busy.has(seatId(s)),
    }));
  }

  cancel(id: string): void {
    const index = this.store.findIndex((b) => b.id === id);
    if (index < 0) {
      throw new NotFoundException(`Booking not found: ${id}`);
    }
    this.store.splice(index, 1);
  }

  private takenSeatIds(showingId: string): Set<string> {
    return new Set(
      this.store
        .filter((b) => b.showingId === showingId)
        .flatMap((b) => b.seats)
        .map(seatId),
    );
  }
}
