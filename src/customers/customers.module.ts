import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Customer, CustomerSchema } from './entities/customer.entity';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Customer.name, schema: CustomerSchema }]), 
    CacheModule.register({
      ttl: 60 * 60 * 1000, // 1 hour
      max: 1000, // maximum number of items in cache
    }), 
  ],
  controllers: [CustomersController],
  providers: [CustomersService],
})
export class CustomersModule {}
