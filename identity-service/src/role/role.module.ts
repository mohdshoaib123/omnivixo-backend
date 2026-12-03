import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { DATABASES } from "../database/database.constants.js";
import { Role, RoleSchema } from "./schemas/role.schema.js";
import { Permission, PermissionSchema } from "./schemas/permission.schema.js";
import { RolesGuard } from "./role.guard.js";

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Role.name, schema: RoleSchema },
        { name: Permission.name, schema: PermissionSchema },
      ],
      DATABASES.identity.connectionName,
    ),
  ],
  providers: [RolesGuard],
  exports: [RolesGuard,MongooseModule],
})
export class RolesModule {}
