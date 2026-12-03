import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import * as bcrypt from "bcrypt";
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ForgotPasswordDto } from './dto/forget-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

@Injectable()
export class AuthService {

  constructor(private userService: UserService,
      private jwtService: JwtService,) {}
  
        async register(dto: RegisterDto) {
      const user = await this.userService.register(dto);
  
      const accessToken = await this.jwtService.signAsync({
        sub: String(user.id),
        email: user.email,
        roles: user.roles,
      });
        return {
      user: { id: user.id, email: user.email },
      accessToken,
    };
}

async login(dto: LoginDto) {
    const user = await this.userService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException("Invalid credentials");

  

const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Invalid credentials");

    const accessToken = await this.jwtService.signAsync({
      sub: String(user._id),
      email: user.email,
      roles: user.roles,
    });

    return { accessToken };
  }


  // 1. CHANGE PASSWORD (logged-in user)
async changePassword(userId: string, dto: ChangePasswordDto) {
  if (dto.newPassword !== dto.confirmPassword) {
    throw new BadRequestException("Passwords do not match");
  }

  const user = await this.userService.findByIdWithPassword(userId);
  if (!user) throw new NotFoundException("User not found");

  const ok = await bcrypt.compare(dto.oldPassword, user.passwordHash);
  if (!ok) throw new UnauthorizedException("Old password is incorrect");

  if (dto.oldPassword === dto.newPassword) {
    throw new BadRequestException("New password must be different");
  }

  const passwordHash = await bcrypt.hash(dto.newPassword, 10);
  await this.userService.updatePassword(userId, passwordHash);

  return { message: "Password changed successfully" };
}


// 2. FORGOT PASSWORD (reset token banata hai)
async forgotPassword(dto: ForgotPasswordDto) {


  const user = await this.userService.findByEmail(dto.email);
if (!user) {
    throw new BadRequestException("user with this email does not exist");
    }
return { message: "you can reset the password" };

}

// 3. RESET PASSWORD (token + naya password)

async resetPassword(
  tokenUser: {
    sub: string;
    email: string;
    roles: string[];
  },
  dto: ResetPasswordDto,
) {
  

  if (dto.newPassword !== dto.confirmPassword) {
    throw new BadRequestException("Passwords do not match");
  }

 

  const passwordHash = await bcrypt.hash(dto.newPassword, 10);
  await this.userService.updatePassword(tokenUser.sub, passwordHash);

  return { message: "Password reset successfully" };
}

}



