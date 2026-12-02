import { Module } from "@nestjs/common";
import { ConnectCryptoController } from "./connect-crypto.controller";
import { ConnectCryptoService } from "./connect-crypto.service";

@Module({
  controllers: [ConnectCryptoController],
  providers: [ConnectCryptoService],
  exports: [ConnectCryptoService],
})
export class ConnectCryptoModule {}
