import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum AssignmentDecision {
  ACCEPT = 'accept',
  REJECT = 'reject',
}

export class RespondAssignmentDto {
  @IsEnum(AssignmentDecision)
  decision!: AssignmentDecision;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
