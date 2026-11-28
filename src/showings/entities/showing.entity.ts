import { ApiProperty } from '@nestjs/swagger';

export class Showing {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  hallId: string;

  @ApiProperty({ example: '2030-09-01T17:00:00.000Z' })
  startsAt: string;

  @ApiProperty({ example: 11000, description: 'Копійки' })
  price: number;
}

export class ShowingCard {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Тіні забутих предків' })
  filmTitle: string;

  @ApiProperty({ example: 'Зал «Довженко»' })
  hallName: string;

  @ApiProperty({ example: '2030-09-01T17:00:00.000Z' })
  startsAt: string;

  @ApiProperty({ example: 11000, description: 'Копійки' })
  price: number;
}
