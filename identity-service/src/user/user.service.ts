import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from './schemas/user.schema.js';
import { Model } from 'mongoose';
import { RegisterDto } from './dto/register.dto.js';
import * as bcrypt from "bcrypt";
import { UpdateProfileDto } from './dto/update-profile.dto.js';



@Injectable()
export class UserService {

  constructor(@InjectModel(User.name) private User: Model<User>){}
 
  

    async register(dto: RegisterDto) {

       const { password, confirmPassword,  } = dto;

  
  if (password !== confirmPassword) {
    throw new BadRequestException("Passwords do not match");
  }
    const exists = await this.User.exists({ email: dto.email });
    if (exists) throw new ConflictException("Email already registered");

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.User.create({
      email:dto.email,
      passwordHash:passwordHash,
      phone:dto.phone,
      profile:{
       firstName: dto.firstName,
        lastName: dto.lastName
      }
    })
    return user;
  }

  async findByEmail(email: string) {
    return this.User.findOne({ email }).select("+passwordHash");
  }

  async getProfile(userId: string) {
    return this.User.findById(userId).select("-passwordHash");
  }

  async updateStatus(id: string, status: string) {
  const user = await this.User.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true },
  );
  if (!user) throw new NotFoundException("User not found");
  return user;
}

async updateProfile(id: string, dto: UpdateProfileDto) {
  const set: Record<string, string> = {};
  for (const [key, value] of Object.entries(dto)) {
    if (value !== undefined) set[`profile.${key}`] = value;
  }

  const user = await this.User.findByIdAndUpdate(
    id,
    { $set: set },
    { new: true },
  );
  if (!user) throw new NotFoundException("User not found");
  return user;
}

async findByIdWithPassword(id: string) {
  return this.User.findById(id).select("+passwordHash");
}

async updatePassword(id: string, passwordHash: string) {
  await this.User.findByIdAndUpdate(id, { passwordHash });
}


}
