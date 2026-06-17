import mongoose from 'mongoose';

let mongod = null;

const connectDB = async () => {
  try {
    let uri = process.env.MONGO_URI;

    // Fallback if no MONGO_URI or we choose memory server
    if (!uri || uri.includes('127.0.0.1') || uri.includes('localhost')) {
      try {
        console.log('Attempting local database connection...');
        const conn = await mongoose.connect(uri || 'mongodb://127.0.0.1:27017/notes-app', { serverSelectionTimeoutMS: 2000 });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return;
      } catch (err) {
        console.log('Local MongoDB not running. Spinning up MongoMemoryServer fallback...');
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        mongod = await MongoMemoryServer.create();
        uri = mongod.getUri();
      }
    }

    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
