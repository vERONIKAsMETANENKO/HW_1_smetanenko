import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID, Matches } from 'class-validator';

export class ScheduleQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Лише сеанси фільму' })
  @IsOptional()
  @IsUUID('4')
  filmId?: string;

  @ApiPropertyOptional({
    example: '2030-09-01',
    description: 'Доба початку сеансу (UTC), YYYY-MM-DD',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date: очікується YYYY-MM-DD' })
  @IsDateString({ strict: true }, { message: 'date: такої дати не існує' })
  date?: string;
}
