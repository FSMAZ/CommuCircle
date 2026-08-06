import { Module, MiddlewareConsumer, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { MailModule } from "./mail/mail.module";
import { AuthModule } from "./auth/auth.module";
import { MeModule } from "./me/me.module";
import { DevicesModule } from "./devices/devices.module";
import { DailyRoutesModule } from "./daily-routes/daily-routes.module";
import { DiscoveryModule } from "./discovery/discovery.module";
import { DriverDashboardModule } from "./driver-dashboard/driver-dashboard.module";
import { RiderDashboardModule } from "./rider-dashboard/rider-dashboard.module";
import { AdminModule } from "./admin/admin.module";
import { UploadsModule } from "./uploads/uploads.module";
import { ChatModule } from "./chat/chat.module";
import { CommunityModule } from "./community/community.module";
import { HealthController } from "./health.controller";
import { RequestIdMiddleware } from "./common/request-id.middleware";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    MailModule,
    AuthModule,
    MeModule,
    DevicesModule,
    DailyRoutesModule,
    DiscoveryModule,
    DriverDashboardModule,
    RiderDashboardModule,
    AdminModule,
    UploadsModule,
    ChatModule,
    CommunityModule,
  ],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}
