import { ApiProperty } from '@nestjs/swagger';
import { SeatRef } from '../../halls/hall.entity';

export class Booking {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  showingId: string;

  @ApiProperty({ type: [SeatRef] })
  seats: SeatRef[];

  @ApiProperty({
    example: 22000,
    description: 'Ціна × кількість місць, копійки',
  })
  totalPrice: number;
}

export class SeatStatus extends SeatRef {
  @ApiProperty({ example: false })
  isBooked: boolean;
}
