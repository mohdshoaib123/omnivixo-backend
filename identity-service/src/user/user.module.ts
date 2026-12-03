import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema.js';
import { DATABASES } from '../database/database.constants.js';

@Module({
   imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }],DATABASES.identity.connectionName)],
  providers: [UserService],
  controllers: [UserController],
  exports:[UserService, MongooseModule]

})
export class UserModule {}
