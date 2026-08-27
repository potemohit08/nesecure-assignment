import { BadRequestException, Body, Controller, Get, Param, Post } from '@nestjs/common';
import { DeviceReportDto, DesiredConfigurationDto } from './dto';
import { ReconciliationService } from '../reconciliation/reconciliation.service';

@Controller('tenants/:tenantId/devices/:deviceId')
export class ReconciliationController {
  constructor(private readonly service: ReconciliationService) {}

  @Post('reports')
  report(@Param('tenantId') tenantId: string, @Param('deviceId') deviceId: string, @Body() body: DeviceReportDto) {
    if (body.tenant_id !== tenantId || body.device_id !== deviceId) {
      throw new BadRequestException('Report identity must match the URL scope');
    }
    return this.service.processReport({ tenantId, deviceId, configurationVersion: body.configuration_version, reportedAt: body.reported_at });
  }

  @Post('desired-configuration')
  desired(@Param('tenantId') tenantId: string, @Param('deviceId') deviceId: string, @Body() body: DesiredConfigurationDto) {
    return this.service.setDesiredVersion(tenantId, deviceId, body.configuration_version);
  }

  @Post('reconcile')
  reconcile(@Param('tenantId') tenantId: string, @Param('deviceId') deviceId: string) {
    return this.service.reconcile(tenantId, deviceId);
  }

  @Get()
  get(@Param('tenantId') tenantId: string, @Param('deviceId') deviceId: string) {
    return this.service.getState(tenantId, deviceId);
  }
}
