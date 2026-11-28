import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { FilmsService } from '../films/films.service';
import { HallsService } from '../halls/halls.service';
import { CreateShowingDto } from './dto/create-showing.dto';
import { ScheduleQueryDto } from './dto/schedule-query.dto';
import { Showing, ShowingCard } from './entities/showing.entity';

@Injectable()
export class ShowingsService {
  private readonly store: Showing[] = [];

  constructor(
    @Inject(forwardRef(() => FilmsService))
    private readonly films: FilmsService,
    @Inject(forwardRef(() => HallsService))
    private readonly halls: HallsService,
  ) {}

  schedule(input: CreateShowingDto): Showing {
    if (!this.films.lookup(input.filmId)) {
      throw new BadRequestException(`Film not found: ${input.filmId}`);
    }
    if (!this.halls.lookup(input.hallId)) {
      throw new BadRequestException(`Hall not found: ${input.hallId}`);
    }
    const start = new Date(input.startsAt);
    if (start < new Date()) {
      throw new BadRequestException('startsAt is in the past');
    }

    const showing = new Showing();
    showing.id = randomUUID();
    showing.filmId = input.filmId;
    showing.hallId = input.hallId;
    showing.startsAt = start.toISOString();
    showing.price = input.price;
    this.store.push(showing);
    return showing;
  }

  timetable(query: ScheduleQueryDto): ShowingCard[] {
    let rows = this.store.slice();
    if (query.filmId) {
      rows = rows.filter((s) => s.filmId === query.filmId);
    }
    if (query.date) {
      const day = query.date;
      rows = rows.filter((s) => s.startsAt.slice(0, 10) === day);
    }
    rows.sort((a, b) =>
      a.startsAt === b.startsAt
        ? a.id.localeCompare(b.id)
        : a.startsAt.localeCompare(b.startsAt),
    );
    return rows.map((s) => this.card(s));
  }

  require(id: string): Showing {
    const showing = this.store.find((s) => s.id === id);
    if (!showing) {
      throw new NotFoundException(`Showing not found: ${id}`);
    }
    return showing;
  }

  details(id: string): ShowingCard {
    return this.card(this.require(id));
  }

  countForFilm(filmId: string): number {
    return this.store.filter((s) => s.filmId === filmId).length;
  }

  countForHall(hallId: string): number {
    return this.store.filter((s) => s.hallId === hallId).length;
  }

  private card(showing: Showing): ShowingCard {
    return {
      id: showing.id,
      filmTitle: this.films.require(showing.filmId).title,
      hallName: this.halls.require(showing.hallId).name,
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
