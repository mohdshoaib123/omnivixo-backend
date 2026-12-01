import { Body, Controller, Get, Post, UseGuards, } from '@nestjs/common';

import { RegisterDto } from './dto/register.dto.js';
import { UserService } from './user.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@Controller('user')
export class UserController {
   constructor(private readonly userService:UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get("me")
  getProfile(@Req() req) {
    return this.userService.getProfile(req.user.sub);
  }

 @UseGuards(JwtAuthGuard)
 @Patch("me")
  updateMe(@Req() req, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id/status")
  updateStatus(@Param("id") id: string, @Body() dto: UpdateStatusDto) {
    return this.userService.updateStatus(id, dto.status);
  }

   
}
