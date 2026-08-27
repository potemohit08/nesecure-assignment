import { Injectable, Logger } from '@nestjs/common';
import { DeliveryGateway, DeliveryResult } from '../common/domain';

@Injectable()
export class LoggingDeliveryGateway implements DeliveryGateway {
  private readonly logger = new Logger(LoggingDeliveryGateway.name);

  async deliver(input: { tenantId: string; deviceId: string; desiredVersion: number; idempotencyKey: string }): Promise<DeliveryResult> {
    this.logger.log(`configuration delivery requested tenant=${input.tenantId} device=${input.deviceId} version=${input.desiredVersion} key=${input.idempotencyKey}`);
    return { outcome: 'DELIVERED' };
  }
}
