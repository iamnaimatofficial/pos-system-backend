import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';

import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  /**
   * ============================
   * CREATE CUSTOMER
   * POST /customers
   * ============================
   */
  @Post()
  create(@Body() createCustomerDto: CreateCustomerDto) {
    return this.customersService.create(createCustomerDto);
  }

  /**
   * ============================
   * GET ALL CUSTOMERS
   * GET /customers
   * Supports pagination, sorting & filters
   * ============================
   */
  @Get()
  findAll(@Query() query: QueryCustomerDto) {
    return this.customersService.findAll(query);
  }

  /**
   * ============================
   * GET CUSTOMER BY ID
   * GET /customers/:id
   * ============================
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.customersService.findOne(id);
  }

  /**
   * ============================
   * UPDATE CUSTOMER
   * PATCH /customers/:id
   * ============================
   */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ) {
    return this.customersService.update(id, updateCustomerDto);
  }

  /**
   * ============================
   * DELETE CUSTOMER
   * DELETE /customers/:id
   * ============================
   */
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.customersService.remove(id);
  }
}
