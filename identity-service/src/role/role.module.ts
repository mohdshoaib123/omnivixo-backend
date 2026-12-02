import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { DATABASES } from "../../database/database.constants";
import { permissionSchema } from "./schemas/permission.schema";
import { roleSchema } from "./schemas/role.schema";
import { RolesGuard } from "./roles.guard";

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: "Role", schema: roleSchema },
        { name: "Permission", schema: permissionSchema },
      ],
      DATABASES.identity.connectionName,
    ),
  ],
  providers: [RolesGuard],
  exports: [RolesGuard],
})
export class RolesModule {}
