import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { User, USER_ROLES } from "../user/schemas/user.schema.js";
import { DATABASES } from "../database/database.constants.js";
import { Role } from "../role/schemas/role.schema.js";
import { Permission } from "../role/schemas/permission.schema.js";


type UserRole = (typeof USER_ROLES)[number];
const db = DATABASES.identity.connectionName;
const opts = { upsert: true, new: true, setDefaultsOnInsert: true };

@Injectable()
export class AccessControlService {
  constructor(
    @InjectModel(Role.name, db) private Role: Model<any>,
    @InjectModel(Permission.name, db) private Permission: Model<any>,
    @InjectModel(User.name, db) private User: Model<any>,
  ) {}

  listRoles() {
    return this.Role.find().sort({ key: 1 }).lean();
  }

  listPermissions() {
    return this.Permission.find().sort({ key: 1 }).lean();
  }

  upsertRole(dto: { key: string; name: string; description?: string; permissionKeys?: string[] }) {
    return this.Role.findOneAndUpdate({ key: dto.key }, { $set: dto }, opts);
  }

  upsertPermission(dto: { key: string; description?: string }) {
    return this.Permission.findOneAndUpdate({ key: dto.key }, { $set: dto }, opts);
  }

  async assignRole(email: string, role: UserRole) {
    const user = await this.User.findOneAndUpdate(
      { email },
      { $addToSet: { roles: role } }, // duplicate add nahi hoga
      { new: true },
    );
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  async removeRole(email: string, role: UserRole) {
    const user = await this.User.findOneAndUpdate(
      { email },
      { $pull: { roles: role } },
      { new: true },
    );
    if (!user) throw new NotFoundException("User not found");

    if (user.roles.length === 0) {
      user.roles = ["customer"]; // kam se kam ek role hamesha rahe
      await user.save();
    }
    return user;
}
}