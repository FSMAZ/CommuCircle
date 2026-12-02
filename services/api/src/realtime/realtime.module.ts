import { Global, Module } from "@nestjs/common";
import { PresenceService } from "./presence.service";
import { RealtimeGateway } from "./realtime.gateway";
import { RealtimePublisher } from "./realtime.publisher";

@Global()
@Module({
  providers: [RealtimePublisher, RealtimeGateway, PresenceService],
  exports: [RealtimePublisher, PresenceService],
})
export class RealtimeModule {}
