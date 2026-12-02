import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { DATABASES } from "../../database/database.constants";
import { userSchema } from "../auth/schemas/user.schema";
import { permissionSchema } from "../roles/schemas/permission.schema";
import { roleSchema } from "../roles/schemas/role.schema";
import { RolesModule } from "../roles/roles.module";
import { AccessControlController } from "./access-control.controller";
import { AccessControlService } from "./access-control.service";

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: "User", schema: userSchema },
        { name: "Role", schema: roleSchema },
        { name: "Permission", schema: permissionSchema },
      ],
      DATABASES.identity.connectionName,
    ),
    RolesModule,
  ],
  controllers: [AccessControlController],
  providers: [AccessControlService],
  exports: [AccessControlService],
})
export class AccessControlModule {}
