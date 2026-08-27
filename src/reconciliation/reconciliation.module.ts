import { Module } from '@nestjs/common';
import { DeliveryModule } from '../delivery/delivery.module';
import { StateModule } from '../state/state.module';
import { ReconciliationService } from './reconciliation.service';

@Module({ imports: [StateModule, DeliveryModule], providers: [ReconciliationService], exports: [ReconciliationService] })
export class ReconciliationModule {}
