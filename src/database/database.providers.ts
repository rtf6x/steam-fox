import * as mongoose from 'mongoose';
import settings from '../settings';

export const databaseProviders = [
  {
    provide: 'DATABASE_CONNECTION',
    useFactory: async (): Promise<typeof mongoose> =>
      await mongoose.connect(settings.db, { useNewUrlParser: true }),
  },
];
