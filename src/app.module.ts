import { Module } from '@nestjs/common';
import { FilmsModule } from './films/films.module';
import { HallsModule } from './halls/halls.module';
import { ShowingsModule } from './showings/showings.module';

@Module({
  imports: [FilmsModule, HallsModule, ShowingsModule],
})
export class AppModule {}
