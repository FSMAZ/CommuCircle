import { Module, MiddlewareConsumer, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { MailModule } from "./mail/mail.module";
import { AuthModule } from "./auth/auth.module";
import { FirebaseModule } from "./firebase/firebase.module";
import { MeModule } from "./me/me.module";
import { DevicesModule } from "./devices/devices.module";
import { DailyRoutesModule } from "./daily-routes/daily-routes.module";
import { CommuteRoutesModule } from "./commute-routes/commute-routes.module";
import { DiscoveryModule } from "./discovery/discovery.module";
import { DriverDashboardModule } from "./driver-dashboard/driver-dashboard.module";
import { RiderDashboardModule } from "./rider-dashboard/rider-dashboard.module";
import { AdminModule } from "./admin/admin.module";
import { UploadsModule } from "./uploads/uploads.module";
import { ChatModule } from "./chat/chat.module";
import { CommunityModule } from "./community/community.module";
import { RealtimeModule } from "./realtime/realtime.module";
import { BlocksModule } from "./blocks/blocks.module";
import { RewardsModule } from "./rewards/rewards.module";
import { ReferralsModule } from "./referrals/referrals.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { TripsModule } from "./trips/trips.module";
import { GeoModule } from "./geo/geo.module";
import { RoutingModule } from "./routing/routing.module";
import { PricingModule } from "./pricing/pricing.module";
import { CareersModule } from "./careers/careers.module";
import { HealthController } from "./health.controller";
import { LaunchController } from "./launch.controller";
import { RequestIdMiddleware } from "./common/request-id.middleware";
import { PreLaunchGuard } from "./common/pre-launch.guard";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    MailModule,
    FirebaseModule,
    NotificationsModule,
    AuthModule,
    MeModule,
    DevicesModule,
    DailyRoutesModule,
    CommuteRoutesModule,
    DiscoveryModule,
    DriverDashboardModule,
    RiderDashboardModule,
    AdminModule,
    UploadsModule,
    ChatModule,
    CommunityModule,
    RealtimeModule,
    BlocksModule,
    RewardsModule,
    ReferralsModule,
    TripsModule,
    GeoModule,
    RoutingModule,
    PricingModule,
    CareersModule,
  ],
  controllers: [HealthController, LaunchController],
  providers: [PreLaunchGuard],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}
