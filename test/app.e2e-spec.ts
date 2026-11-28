import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

const UNKNOWN_ID = 'b1c2d3e4-0000-4000-8000-123456789abc';
const FUTURE = '2031-03-14T19:00:00Z';

type Agent = ReturnType<typeof request>;

interface Fixture {
  filmId: string;
  hallId: string;
  showingId: string;
}

async function startApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const nestApp = moduleRef.createNestApplication<INestApplication<App>>();
  nestApp.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidUnknownValues: true,
      transform: true,
    }),
  );
  await nestApp.init();
  return nestApp;
}

const filmPayload = (overrides: Record<string, unknown> = {}) => ({
  title: 'Interstellar',
  durationMinutes: 169,
  releaseYear: 2014,
  ...overrides,
});

const hallPayload = (overrides: Record<string, unknown> = {}) => ({
  name: 'Red hall',
  rows: 4,
  seatsPerRow: 6,
  ...overrides,
});

const seat = (row: number, place: number) => ({ row, seat: place });

describe('Cinema API', () => {
  let app: INestApplication<App>;
  let api: Agent;

  beforeEach(async () => {
    app = await startApp();
    api = request(app.getHttpServer());
  });

  afterEach(() => app.close());

  const addFilm = async (overrides: Record<string, unknown> = {}) =>
    (await api.post('/films').send(filmPayload(overrides)).expect(201))
      .body as {
      id: string;
      title: string;
    };

  const addHall = async (overrides: Record<string, unknown> = {}) =>
    (await api.post('/halls').send(hallPayload(overrides)).expect(201))
      .body as {
      id: string;
    };

  const addShowing = async (
    filmId: string,
    hallId: string,
    startsAt = FUTURE,
    price = 9900,
  ) =>
    (
      await api
        .post('/showings')
        .send({ filmId, hallId, startsAt, price })
        .expect(201)
    ).body as { id: string };

  const prepare = async (): Promise<Fixture> => {
    const film = await addFilm();
    const hall = await addHall();
    const showing = await addShowing(film.id, hall.id);
    return { filmId: film.id, hallId: hall.id, showingId: showing.id };
  };

  describe('/films', () => {
    it('supports the full lifecycle of a film', async () => {
      const created = await api
        .post('/films')
        .send({ ...filmPayload(), unknownField: true })
        .expect(201);
      expect(created.body).toStrictEqual({
        id: expect.any(String),
        ...filmPayload(),
      });
      const { id } = created.body as { id: string };

      const list = await api.get('/films').expect(200);
      expect(list.body).toStrictEqual([created.body]);
      await api.get(`/films/${id}`).expect(200, created.body);

      const updated = await api
        .patch(`/films/${id}`)
        .send({ title: 'Interstellar (IMAX)' })
        .expect(200);
      expect(updated.body.title).toBe('Interstellar (IMAX)');

      await api.delete(`/films/${id}`).expect(204, '');
      await api.get(`/films/${id}`).expect(404);
      await api.delete(`/films/${UNKNOWN_ID}`).expect(404);
    });

    it.each([
      ['duration is missing', { durationMinutes: undefined }],
      ['duration is a string', { durationMinutes: '169' }],
    ])('returns 400 when %s', async (_case, overrides) => {
      await api.post('/films').send(filmPayload(overrides)).expect(400);
    });

    it('returns 400 for a wrongly typed update', async () => {
      const film = await addFilm();
      await api
        .patch(`/films/${film.id}`)
        .send({ releaseYear: 'last year' })
        .expect(400);
    });
  });

  describe('/halls', () => {
    it('builds the seat map row by row', async () => {
      const hall = await addHall();
      const { body } = await api.get(`/halls/${hall.id}`).expect(200);
      expect(body.seats).toHaveLength(24);
      expect(body.seats.at(0)).toStrictEqual(seat(1, 1));
      expect(body.seats.at(-1)).toStrictEqual(seat(4, 6));
    });

    it('rejects duplicates, fractional sizes and unknown ids', async () => {
      await addHall();
      await api
        .post('/halls')
        .send(hallPayload({ rows: 1 }))
        .expect(409);
      await api
        .post('/halls')
        .send(hallPayload({ name: 'Blue hall', seatsPerRow: 2.5 }))
        .expect(400);
      await api.get(`/halls/${UNKNOWN_ID}`).expect(404);
    });

    it('keeps films and halls that have showings', async () => {
      const { filmId, hallId } = await prepare();
      await api.delete(`/films/${filmId}`).expect(409);
      await api.delete(`/halls/${hallId}`).expect(409);
    });
  });

  describe('/showings', () => {
    it('validates every field of a new showing', async () => {
      const { filmId, hallId } = await prepare();
      const valid = { filmId, hallId, startsAt: FUTURE, price: 9900 };

      const noFilm = await api
        .post('/showings')
        .send({ ...valid, filmId: UNKNOWN_ID })
        .expect(400);
      expect(noFilm.body.message).toContain('Film');

      const invalid = [
        { hallId: UNKNOWN_ID },
        { startsAt: 'tomorrow' },
        { startsAt: '1999-12-31T23:00:00Z' },
        { price: 0 },
      ];
      for (const change of invalid) {
        await api
          .post('/showings')
          .send({ ...valid, ...change })
          .expect(400);
      }
    });

    it('lists showings by time with film and hall names', async () => {
      const { filmId, hallId, showingId } = await prepare();
      const second = await addFilm({ title: 'Arrival', releaseYear: 2016 });
      await addShowing(filmId, hallId, '2031-03-10T08:00:00Z');
      await addShowing(filmId, hallId, '2031-03-11T08:00:00Z');
      await addShowing(second.id, hallId, '2031-03-10T15:00:00Z');

      const { body: all } = await api.get('/showings').expect(200);
      expect(all).toHaveLength(4);
      const starts = all.map((item: { startsAt: string }) => item.startsAt);
      expect(starts).toStrictEqual([...starts].sort());

      const { body: byDay } = await api
        .get('/showings')
        .query({ filmId, date: '2031-03-10' })
        .expect(200);
      expect(byDay).toHaveLength(1);
      expect(byDay[0]).toMatchObject({
        filmTitle: 'Interstellar',
        hallName: 'Red hall',
        startsAt: '2031-03-10T08:00:00.000Z',
      });
      expect(byDay[0]).not.toHaveProperty('filmId');

      for (const date of ['2031-3-10', '2031-02-31']) {
        await api.get('/showings').query({ date }).expect(400);
      }

      const one = await api.get(`/showings/${showingId}`).expect(200);
      expect(one.body.hallName).toBe('Red hall');
      await api.get(`/showings/${UNKNOWN_ID}`).expect(404);
    });
  });

  describe('bookings', () => {
    it('books seats, rejects bad requests and frees seats on cancel', async () => {
      const { showingId } = await prepare();
      const bookingsUrl = `/showings/${showingId}/bookings`;
      const pair = [seat(2, 2), seat(2, 3)];

      const first = await api
        .post(bookingsUrl)
        .send({ seats: pair })
        .expect(201);
      expect(first.body.totalPrice).toBe(19800);

      const badRequests = [
        [],
        [{ row: 2 }],
        [seat(3, 1), seat(3, 1)],
        [seat(5, 1)],
        [seat(1, 7)],
      ];
      for (const seats of badRequests) {
        await api.post(bookingsUrl).send({ seats }).expect(400);
      }
      await api
        .post(`/showings/${UNKNOWN_ID}/bookings`)
        .send({ seats: [seat(1, 1)] })
        .expect(404);

      await api
        .post(bookingsUrl)
        .send({ seats: [seat(4, 4), seat(2, 3)] })
        .expect(409);

      const map = await api.get(`/showings/${showingId}/seats`).expect(200);
      expect(map.body).toHaveLength(24);
      const taken = map.body
        .filter((place: { isBooked: boolean }) => place.isBooked)
        .map((place: { row: number; seat: number }) => [place.row, place.seat]);
      expect(taken).toStrictEqual([
        [2, 2],
        [2, 3],
      ]);

      expect((await api.get(bookingsUrl).expect(200)).body).toHaveLength(1);
      expect((await api.get('/bookings').expect(200)).body).toHaveLength(1);

      await api.delete(`/bookings/${first.body.id}`).expect(204);
      await api.delete(`/bookings/${first.body.id}`).expect(404);
      await api.post(bookingsUrl).send({ seats: pair }).expect(201);
    });
  });
});
