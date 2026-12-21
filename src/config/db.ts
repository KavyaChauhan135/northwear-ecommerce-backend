import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';

mongoose.set('strictQuery', true);

export const connectDB = async (uri: string = env.mongoUri): Promise<typeof mongoose> => {
  const connection = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  logger.info(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  return connection;
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.connection.close();
};
