import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '../common/constants/roles.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { AssignmentsService } from './assignments.service';
import { AssignProviderDto } from './dto/assign-provider.dto';
import { ListAssignmentsQueryDto } from './dto/list-assignments-query.dto';
import { RespondAssignmentDto } from './dto/respond-assignment.dto';

@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Roles(Role.SMART_ADMIN, Role.SUPER_ADMIN, Role.VENDOR)
  @Post()
  assignProvider(
    @CurrentUser() user: AuthUser,
    @Body() dto: AssignProviderDto,
  ) {
    return this.assignmentsService.assignOrReassignProvider(dto, user);
  }

  @Roles(Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Get()
  listAssignments(
    @CurrentUser() user: AuthUser,
    @Query() query: ListAssignmentsQueryDto,
  ) {
    return this.assignmentsService.listAssignments(user, query);
  }

  @Roles(Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Get(':bookingId')
  getAssignment(
    @CurrentUser() user: AuthUser,
    @Param('bookingId') bookingId: string,
  ) {
    return this.assignmentsService.getAssignmentByBookingId(bookingId, user);
  }

  @Roles(Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Patch(':bookingId/respond')
  respondToAssignment(
    @CurrentUser() user: AuthUser,
    @Param('bookingId') bookingId: string,
    @Body() dto: RespondAssignmentDto,
  ) {
    return this.assignmentsService.respondToAssignment(bookingId, user, dto);
  }
}
