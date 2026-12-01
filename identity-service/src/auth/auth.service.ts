import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import * as bcrypt from "bcrypt";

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
}



