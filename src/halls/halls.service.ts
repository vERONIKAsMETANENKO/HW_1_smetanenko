import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { hallSeats } from '../shared/seats';
import { ShowingsService } from '../showings/showings.service';
import { CreateHallDto } from './dto/create-hall.dto';
import { Hall, HallScheme } from './hall.entity';

const sameName = (a: string, b: string): boolean =>
  a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

@Injectable()
export class HallsService {
  private readonly store: Hall[] = [];

  constructor(
    @Inject(forwardRef(() => ShowingsService))
    private readonly showings: ShowingsService,
  ) {}

  list(): Hall[] {
    return this.store.slice();
  }

  lookup(id: string): Hall | undefined {
    return this.store.find((hall) => hall.id === id);
  }

  require(id: string): Hall {
    const hall = this.lookup(id);
    if (hall === undefined) {
      throw new NotFoundException(`Hall not found: ${id}`);
    }
    return hall;
  }

  scheme(id: string): HallScheme {
    const hall = this.require(id);
    return { ...hall, seats: hallSeats(hall) };
  }

  add(input: CreateHallDto): Hall {
    const name = input.name.trim();
    if (this.store.some((hall) => sameName(hall.name, name))) {
      throw new ConflictException(`Hall name "${name}" is already in use`);
    }
    const hall = new Hall();
    hall.id = randomUUID();
    hall.name = name;
    hall.rows = input.rows;
    hall.seatsPerRow = input.seatsPerRow;
    this.store.push(hall);
    return hall;
  }

  drop(id: string): void {
    const hall = this.require(id);
    if (this.showings.countForHall(hall.id) > 0) {
      throw new ConflictException(
        `Hall ${id} has scheduled showings, remove them first`,
      );
    }
    this.store.splice(this.store.indexOf(hall), 1);
  }
}
