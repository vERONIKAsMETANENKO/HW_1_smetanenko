import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ShowingsService } from '../showings/showings.service';
import { CreateFilmDto, UpdateFilmDto } from './dto/film-input.dto';
import { Film } from './film.entity';

@Injectable()
export class FilmsService {
  private readonly store: Film[] = [];

  constructor(
    @Inject(forwardRef(() => ShowingsService))
    private readonly showings: ShowingsService,
  ) {}

  list(): Film[] {
    return this.store.slice();
  }

  lookup(id: string): Film | undefined {
    return this.store.find((film) => film.id === id);
  }

  require(id: string): Film {
    const film = this.lookup(id);
    if (film === undefined) {
      throw new NotFoundException(`Film not found: ${id}`);
    }
    return film;
  }

  add(input: CreateFilmDto): Film {
    const film = new Film();
    film.id = randomUUID();
    film.title = input.title;
    film.durationMinutes = input.durationMinutes;
    film.releaseYear = input.releaseYear;
    this.store.push(film);
    return film;
  }

  edit(id: string, input: UpdateFilmDto): Film {
    const film = this.require(id);
    if (input.title !== undefined) film.title = input.title;
    if (input.durationMinutes !== undefined) {
      film.durationMinutes = input.durationMinutes;
    }
    if (input.releaseYear !== undefined) film.releaseYear = input.releaseYear;
    return film;
  }

  drop(id: string): void {
    const film = this.require(id);
    if (this.showings.countForFilm(film.id) > 0) {
      throw new ConflictException(
        `Film ${id} has scheduled showings, remove them first`,
      );
    }
    this.store.splice(this.store.indexOf(film), 1);
  }
}
