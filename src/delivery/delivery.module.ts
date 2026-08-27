import { Module } from '@nestjs/common';
import { DELIVERY_GATEWAY } from '../reconciliation/reconciliation.service';
import { LoggingDeliveryGateway } from './delivery.gateway';

@Module({ providers: [{ provide: DELIVERY_GATEWAY, useClass: LoggingDeliveryGateway }], exports: [DELIVERY_GATEWAY] })
export class DeliveryModule {}
