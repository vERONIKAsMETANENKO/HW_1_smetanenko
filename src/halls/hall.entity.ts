import { ApiProperty } from '@nestjs/swagger';

export class SeatRef {
  @ApiProperty({ example: 1 })
  row: number;

  @ApiProperty({ example: 1 })
  seat: number;
}

export class Hall {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Зал «Довженко»' })
  name: string;

  @ApiProperty({ example: 6 })
  rows: number;

  @ApiProperty({ example: 10 })
  seatsPerRow: number;
}

export class HallScheme extends Hall {
  @ApiProperty({ type: [SeatRef], description: 'Усі місця залу' })
  seats: SeatRef[];
}
