import "dotenv/config";
import http from "http";
import app from "./app";
import { prisma } from "./lib/prisma";
import config from "./config/index";

const PORT = Number(config.port) || 5000;
const isVercelServerless = Boolean(process.env.VERCEL);

const startServer = async (): Promise<http.Server | null> => {
  try {
    await prisma.$connect();
    console.log("Connected to the database successfully");

    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    server.on("error", async (error: NodeJS.ErrnoException) => {
      console.error("HTTP server error:", error);
      await prisma.$disconnect();
      process.exit(1);
    });

    return server;
  } catch (error) {
    console.error("Error starting the server:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

if (!isVercelServerless) {
  void startServer().then((server) => {
    const shutdown = async (signal: string) => {
      console.log(`\nReceived ${signal}. Closing server and database connection...`);

      if (server) {
        server.close(async () => {
          await prisma.$disconnect();
          process.exit(0);
        });
      } else {
        await prisma.$disconnect();
        process.exit(0);
      }
    };

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
  });
}

export default app;