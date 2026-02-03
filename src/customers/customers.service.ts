import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { plainToInstance } from 'class-transformer';

import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { CustomerResponseDto } from './dto/customer-response.dto';
import { Customer, CustomerDocument } from './schemas/customer.schema';
import { CacheService, CacheKeys } from '../common/cache';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,

    // ✅ Global cache service (shared across app)
    private readonly cacheService: CacheService,
  ) {}

  /**
   * ============================
   * CREATE CUSTOMER
   * ============================
   */
  async create(
    createCustomerDto: CreateCustomerDto,
  ): Promise<CustomerResponseDto> {
    try {
      await this.checkExistingCustomer(
        createCustomerDto.email,
        createCustomerDto.phone,
      );

      const customer = await this.customerModel.create(createCustomerDto);

      // ❌ Any list cache is now stale
      await this.cacheService.delByPattern('customers:list:*');

      return this.mapToResponseDto(customer.toObject());
    } catch (error) {
      this.logger.error(error.message, error.stack);

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ConflictException(
          `Customer with this ${field} already exists`,
        );
      }
      throw error;
    }
  }

  /**
   * ============================
   * FIND ALL (PAGINATED + CACHED)
   * ============================
   */
  async findAll(query: QueryCustomerDto) {
    const cacheKey = CacheKeys.customersList(query);

    // ✅ 1. Try cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) return cached;

    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      ...filters
    } = query;

    const skip = (page - 1) * limit;
    const filterQuery = this.buildFilterQuery(filters);

    const [customers, total] = await Promise.all([
      this.customerModel
        .find(filterQuery)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.customerModel.countDocuments(filterQuery),
    ]);

    const response = {
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
      data: customers.map(c => this.mapToResponseDto(c)),
    };

    // ✅ 2. Save to cache (5 minutes)
    await this.cacheService.set(cacheKey, response, 300);

    return response;
  }

  /**
   * ============================
   * FIND ONE BY ID (CACHED)
   * ============================
   */
  async findOne(id: string): Promise<CustomerResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid customer ID');
    }

    const cacheKey = CacheKeys.customer(id);

    // ✅ Cache-first
    const cached = await this.cacheService.get<CustomerResponseDto>(cacheKey);
    if (cached) return cached;

    const customer = await this.customerModel.findById(id).lean();
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const response = this.mapToResponseDto(customer);

    await this.cacheService.set(cacheKey, response, 300);

    return response;
  }

  /**
   * ============================
   * UPDATE CUSTOMER
   * ============================
   */
  async update(
    id: string,
    updateCustomerDto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid customer ID');
    }

    if (updateCustomerDto.email || updateCustomerDto.phone) {
      await this.checkExistingCustomer(
        updateCustomerDto.email,
        updateCustomerDto.phone,
        id,
      );
    }

    const customer = await this.customerModel
      .findByIdAndUpdate(id, updateCustomerDto, {
        new: true,
        runValidators: true,
      })
      .lean();

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // ❌ Invalidate stale cache
    await this.cacheService.del(CacheKeys.customer(id));
    await this.cacheService.delByPattern('customers:list:*');

    return this.mapToResponseDto(customer);
  }

  /**
   * ============================
   * DELETE CUSTOMER
   * ============================
   */
  async remove(id: string): Promise<CustomerResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid customer ID');
    }

    const customer = await this.customerModel.findByIdAndDelete(id).lean();
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    await this.cacheService.del(CacheKeys.customer(id));
    await this.cacheService.delByPattern('customers:list:*');

    return this.mapToResponseDto(customer);
  }

  /**
   * ============================
   * HELPERS
   * ============================
   */

  private buildFilterQuery(filters: Partial<QueryCustomerDto>) {
    const query: any = {};

    if (filters.search) {
      query.$or = [
        { firstName: { $regex: filters.search, $options: 'i' } },
        { lastName: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
        { phone: { $regex: filters.search, $options: 'i' } },
      ];
    }

    if (filters.isActive !== undefined) {
      query.isActive = filters.isActive;
    }

    if (filters.minLoyaltyPoints !== undefined) {
      query.loyaltyPoints = { $gte: filters.minLoyaltyPoints };
    }

    if (filters.maxLoyaltyPoints !== undefined) {
      query.loyaltyPoints = {
        ...query.loyaltyPoints,
        $lte: filters.maxLoyaltyPoints,
      };
    }

    return query;
  }

  private async checkExistingCustomer(
    email?: string,
    phone?: string,
    excludeId?: string,
  ) {
    if (!email && !phone) return;

    const query: any = { $or: [] };

    if (email) query.$or.push({ email: email.toLowerCase().trim() });
    if (phone) query.$or.push({ phone: phone.trim() });

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const exists = await this.customerModel.findOne(query);
    if (exists) {
      throw new ConflictException('Customer already exists');
    }
  }

  private mapToResponseDto(customer: any): CustomerResponseDto {
    return plainToInstance(CustomerResponseDto, {
      ...customer,
      id: customer._id.toString(),
    });
  }
}
