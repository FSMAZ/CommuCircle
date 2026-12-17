import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import { JwtService } from "@nestjs/jwt";
import cookieParser = require("cookie-parser");
import { join } from "path";
import { existsSync, mkdirSync } from "fs";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/http-exception.filter";
import { isCorsOriginAllowed } from "./common/cors-origin";
import { assertProductionRuntime } from "./common/production-security";
import { RejectPrototypeKeysPipe } from "./common/reject-prototype-keys.pipe";
import { securityHeaders } from "./common/security-headers";
import { createUploadGuard } from "./common/upload-file";
import { PrismaService } from "./prisma/prisma.service";

async function bootstrap() {
  assertProductionRuntime();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: false,
  });
  app.disable("x-powered-by");
  app.use(securityHeaders);

  app.enableCors({
    origin: (origin, callback) => {
      callback(null, isCorsOriginAllowed(origin));
    },
    credentials: true,
  });

  const uploadRoot = join(process.cwd(), "uploads");
  if (!existsSync(uploadRoot)) mkdirSync(uploadRoot, { recursive: true });
  app.use(cookieParser());
  app.use(
    "/uploads",
    createUploadGuard(app.get(JwtService), app.get(PrismaService)),
  );
  app.useStaticAssets(uploadRoot, {
    prefix: "/uploads/",
    index: false,
    dotfiles: "deny",
    redirect: false,
  });
  app.useGlobalPipes(
    new RejectPrototypeKeysPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  const redisUrl = process.env.REDIS_URL?.trim();
  if (redisUrl) {
    const { RedisIoAdapter } = await import("./realtime/redis-io.adapter");
    const redisAdapter = new RedisIoAdapter(app);
    await redisAdapter.connectToRedis(redisUrl);
    app.useWebSocketAdapter(redisAdapter);
    // eslint-disable-next-line no-console
    console.log("Realtime: Redis Socket.IO adapter enabled");
  } else {
    // eslint-disable-next-line no-console
    console.log("Realtime: in-memory Socket.IO adapter (set REDIS_URL for multi-node)");
  }

  const port = Number(process.env.API_PORT ?? 3001);
  const host = process.env.API_HOST ?? "0.0.0.0";
  await app.listen(port, host);
  // eslint-disable-next-line no-console
  console.log(`API listening on http://${host}:${port}`);
}

void bootstrap();
