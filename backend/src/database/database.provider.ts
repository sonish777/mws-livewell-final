// src/database/database.provider.ts
import { MongooseModule } from '@nestjs/mongoose';

export const DatabaseProvider = MongooseModule.forRootAsync({
  useFactory: () => {
    const uri = process.env.MONGO_URI || 'mongodb://localhost/livewell';
    console.log('Connecting to MongoDB at', uri);
    return {
      uri,
    };
  },
});
