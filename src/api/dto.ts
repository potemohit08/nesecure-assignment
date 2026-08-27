import { Type } from 'class-transformer';
import { IsISO8601, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class DeviceReportDto {
  @IsString() @IsNotEmpty() tenant_id!: string;
  @IsString() @IsNotEmpty() device_id!: string;
  @Type(() => Number) @IsInt() @Min(0) configuration_version!: number;
  @IsISO8601() reported_at!: string;
}

export class DesiredConfigurationDto {
  @Type(() => Number) @IsInt() @Min(0) configuration_version!: number;
}
