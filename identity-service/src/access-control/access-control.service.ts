import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { DATABASES } from "../../database/database.constants";
import { USER_ROLES } from "../roles/schemas/role.schema";

export interface RoleRecord {
  key: string;
  name: string;
  permissionKeys: string[];
  description: string;
}

export interface PermissionRecord {
  key: string;
  description: string;
}

export interface UserRecord {
  email: string;
  roles: (typeof USER_ROLES)[number][];
  status: string;
}

@Injectable()
export class AccessControlService {
  constructor(
    @InjectModel("Role", DATABASES.identity.connectionName)
    private readonly roles: Model<RoleRecord>,
    @InjectModel("Permission", DATABASES.identity.connectionName)
    private readonly permissions: Model<PermissionRecord>,
    @InjectModel("User", DATABASES.identity.connectionName)
    private readonly users: Model<UserRecord>,
  ) {}

  listRoles() {
    return this.roles.find().sort({ key: 1 }).lean().exec();
  }

  listPermissions() {
    return this.permissions.find().sort({ key: 1 }).lean().exec();
  }

  async upsertRole(dto: {
    key: string;
    name: string;
    description?: string;
    permissionKeys?: string[];
  }) {
    return this.roles.findOneAndUpdate(
      { key: dto.key },
      {
        $set: {
          name: dto.name,
          description: dto.description ?? "",
          permissionKeys: dto.permissionKeys ?? [],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();
  }

  async upsertPermission(dto: { key: string; description?: string }) {
    return this.permissions.findOneAndUpdate(
      { key: dto.key },
      { $set: { description: dto.description ?? "" } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();
  }

  async assignRole(email: string, role: (typeof USER_ROLES)[number]) {
    const user = await this.users.findOne({ email }).exec();
    if (!user) throw new NotFoundException("User not found");
    if (user.roles.includes(role)) return user;

    user.roles = [...user.roles, role];
    return user.save();
  }

  async removeRole(email: string, role: (typeof USER_ROLES)[number]) {
    const user = await this.users.findOne({ email }).exec();
    if (!user) throw new NotFoundException("User not found");
    if (role === "customer" && user.roles.length === 1) {
      throw new ConflictException("A user must keep at least one role");
    }
    user.roles = user.roles.filter((item) => item !== role);
    if (user.roles.length === 0) user.roles = ["customer"];
    return user.save();
  }
}
