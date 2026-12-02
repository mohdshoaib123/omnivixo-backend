import { Body, Controller, Post, UseGuards,Req} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { ForgotPasswordDto } from './dto/forget-password.dto.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

@Controller('auth')
export class AuthController {

  constructor(private authService: AuthService) {}

 @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }


@UseGuards(JwtAuthGuard)
@Post("logout")
logout() {
  return { message: "Logged out successfully" };
}

@Post("forgot-password")
forgotPassword(@Body() dto: ForgotPasswordDto) {
  return this.authService.forgotPassword(dto);
}

@UseGuards(JwtAuthGuard)
@Post("reset-password")
resetPassword(@Req() req: AuthenticatedRequest, @Body() dto: ResetPasswordDto) {
  return this.authService.resetPassword(req.user, dto);
}
}