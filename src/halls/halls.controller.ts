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
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../shared/api-errors.decorator';
import { CreateHallDto } from './dto/create-hall.dto';
import { Hall, HallScheme } from './hall.entity';
import { HallsService } from './halls.service';

const uuid = new ParseUUIDPipe({ version: '4' });

@ApiTags('halls')
@Controller('halls')
export class HallsController {
  constructor(private readonly halls: HallsService) {}

  @Post()
  @ApiResponse({ status: 201, type: Hall, description: 'Створено зал' })
  @ApiErrors({
    400: 'Поле відсутнє, неправильного типу або не ціле додатне',
    409: 'Зал з такою назвою вже існує',
  })
  add(@Body() body: CreateHallDto): Hall {
    return this.halls.add(body);
  }

  @Get()
  @ApiResponse({ status: 200, type: [Hall] })
  list(): Hall[] {
    return this.halls.list();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: HallScheme })
  @ApiErrors({ 400: 'Некоректний UUID', 404: 'Зал не знайдено' })
  one(@Param('id', uuid) id: string): HallScheme {
    return this.halls.scheme(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Зал видалено' })
  @ApiErrors({
    400: 'Некоректний UUID',
    404: 'Зал не знайдено',
    409: 'У залі є сеанси',
  })
  drop(@Param('id', uuid) id: string): void {
    this.halls.drop(id);
  }
}
