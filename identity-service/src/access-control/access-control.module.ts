import { Module } from "@nestjs/common";
import { UserModule } from "../user/user.module.js";
import { RolesModule } from "../role/role.module.js";
import { AccessControlController } from "./access-control.controller.js";
import { AccessControlService } from "./access-control.service.js";

@Module({
  imports: [
    UserModule,
    RolesModule,
  ],
  controllers: [AccessControlController],
  providers: [AccessControlService],
  exports: [AccessControlService],
})
export class AccessControlModule {}
