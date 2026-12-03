import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { AccessControlService } from "./access-control.service.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { Roles } from "../role/role.decorater.js";
import { AssignRoleDto, UpsertPermissionDto, UpsertRoleDto } from "./dto/access-control.dto.js";
import { USER_ROLES } from "../user/schemas/user.schema.js";
import { RolesGuard } from "../role/role.guard.js";


@Controller("admin/access-control")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("super-admin")
export class AccessControlController {
  constructor(private readonly accessControl: AccessControlService) {}

  @Get("roles")
  listRoles() {
    return this.accessControl.listRoles();
  }

  @Get("permissions")
  listPermissions() {
    return this.accessControl.listPermissions();
  }

  @Put("roles")
  upsertRole(@Body() dto: UpsertRoleDto) {
    return this.accessControl.upsertRole(dto);
  }

  @Put("permissions")
  upsertPermission(@Body() dto: UpsertPermissionDto) {
    return this.accessControl.upsertPermission(dto);
  }

  @Post("users/role")
  assignRole(@Body() dto: AssignRoleDto) {
    return this.accessControl.assignRole(dto.email, dto.role);
  }

  @Delete("users/:email/roles/:role")
  removeRole(
    @Param("email") email: string,
    @Param("role") role: (typeof USER_ROLES)[number],
  ) {
    if (!USER_ROLES.includes(role)) {
      throw new BadRequestException("Invalid role");
    }
    return this.accessControl.removeRole(email, role);
  }
}
