import { IsIn } from "class-validator";

export class UpdateStatusDto {
  @IsIn(["pending", "active", "suspended", "disabled"])
  status: string;
}