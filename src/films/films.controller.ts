import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../shared/api-errors.decorator';
import { CreateFilmDto, UpdateFilmDto } from './dto/film-input.dto';
import { Film } from './film.entity';
import { FilmsService } from './films.service';

const uuid = new ParseUUIDPipe({ version: '4' });

@ApiTags('films')
@Controller('films')
export class FilmsController {
  constructor(private readonly films: FilmsService) {}

  @Post()
  @ApiResponse({ status: 201, type: Film, description: 'Створено фільм' })
  @ApiErrors({ 400: 'Поле відсутнє або має неправильний тип' })
  add(@Body() body: CreateFilmDto): Film {
    return this.films.add(body);
  }

  @Get()
  @ApiResponse({ status: 200, type: [Film] })
  list(): Film[] {
    return this.films.list();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: Film })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Фільм не знайдено' })
  one(@Param('id', uuid) id: string): Film {
    return this.films.require(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, type: Film, description: 'Оновлений фільм' })
  @ApiErrors({
    400: 'Неправильний тип поля або некоректний UUID',
    404: 'Фільм не знайдено',
  })
  edit(@Param('id', uuid) id: string, @Body() body: UpdateFilmDto): Film {
    return this.films.edit(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Фільм видалено' })
  @ApiErrors({
    400: 'Некоректний UUID',
    404: 'Фільм не знайдено',
    409: 'Фільм стоїть у розкладі',
  })
  drop(@Param('id', uuid) id: string): void {
    this.films.drop(id);
  }
}
