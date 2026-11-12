import { Global, Module } from "@nestjs/common";
import { FcmDeliveryService } from "./fcm-delivery.service";
import { NotificationService } from "./notification.service";
import { NotificationsController } from "./notifications.controller";

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [NotificationService, FcmDeliveryService],
  exports: [NotificationService],
})
export class NotificationsModule {}
