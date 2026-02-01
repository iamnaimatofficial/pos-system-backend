import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { CustomerResponseDto } from './dto/customer-response.dto';
import { Customer, ICustomer } from './entities/customer.entity';
import { plainToInstance } from 'class-transformer';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<ICustomer>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Creates a new customer
   * @param createCustomerDto - Customer data to create
   * @returns Created customer
   * @throws ConflictException if email or phone already exists
   */
  async create(createCustomerDto: CreateCustomerDto): Promise<CustomerResponseDto> {
    try {
      // Check for existing customer with same email or phone
      await this.checkExistingCustomer(createCustomerDto.email, createCustomerDto.phone);

      const customer = new this.customerModel(createCustomerDto);
      const savedCustomer = await customer.save();

      // Invalidate cache for customer list
      await this.invalidateCustomerListCache();

      return this.mapToResponseDto(savedCustomer.toObject());
    } catch (error) {
      this.logger.error(`Failed to create customer: ${error.message}`, error.stack);
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ConflictException(`Customer with this ${field} already exists`);
      }
      throw error;
    }
  }

  /**
   * Finds all customers with pagination and filtering
   * @param query - Query parameters for filtering and pagination
   * @returns Paginated list of customers
   */
  async findAll(query: QueryCustomerDto): Promise<{
    data: CustomerResponseDto[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }> {
    try {
      const cacheKey = `customers:${JSON.stringify(query)}`;
      const cached = await this.cacheManager.get(cacheKey);
      
      if (cached) {
        return cached as any;
      }

      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc', ...filters } = query;
      const skip = (page - 1) * limit;

      // Build filter query
      const filterQuery = this.buildFilterQuery(filters);

      // Execute queries in parallel for better performance
      const [customers, total] = await Promise.all([
        this.customerModel
          .find(filterQuery)
          .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        this.customerModel.countDocuments(filterQuery).exec(),
      ]);

      const response = {
        data: customers.map(customer => this.mapToResponseDto(customer)),
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      };

      // Cache for 5 minutes
      await this.cacheManager.set(cacheKey, response, 300000);

      return response;
    } catch (error) {
      this.logger.error(`Failed to find customers: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Finds a single customer by ID
   * @param id - Customer ID
   * @returns Customer if found
   * @throws NotFoundException if customer not found
   */
  async findOne(id: string): Promise<CustomerResponseDto> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException('Invalid customer ID format');
      }

      const cacheKey = `customer:${id}`;
      const cached = await this.cacheManager.get(cacheKey);
      
      if (cached) {
        return cached as CustomerResponseDto;
      }

      const customer = await this.customerModel.findById(id).lean().exec();
      
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${id}" not found`);
      }

      const response = this.mapToResponseDto(customer);
      await this.cacheManager.set(cacheKey, response, 300000);

      return response;
    } catch (error) {
      this.logger.error(`Failed to find customer ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Updates a customer
   * @param id - Customer ID
   * @param updateCustomerDto - Data to update
   * @returns Updated customer
   * @throws NotFoundException if customer not found
   * @throws ConflictException if new email or phone conflicts with existing customer
   */
  async update(
    id: string,
    updateCustomerDto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException('Invalid customer ID format');
      }

      // Check if customer exists
      const existingCustomer = await this.customerModel.findById(id).exec();
      if (!existingCustomer) {
        throw new NotFoundException(`Customer with ID "${id}" not found`);
      }

      // Check for conflicts if email or phone is being updated
      if (updateCustomerDto.email || updateCustomerDto.phone) {
        await this.checkExistingCustomer(
          updateCustomerDto.email,
          updateCustomerDto.phone,
          id,
        );
      }

      const updatedCustomer = await this.customerModel
        .findByIdAndUpdate(id, updateCustomerDto, {
          new: true,
          runValidators: true,
        })
        .lean()
        .exec();

      // Invalidate cache
      await this.invalidateCustomerCache(id);
      await this.invalidateCustomerListCache();

      return this.mapToResponseDto(updatedCustomer);
    } catch (error) {
      this.logger.error(`Failed to update customer ${id}: ${error.message}`, error.stack);
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ConflictException(`Customer with this ${field} already exists`);
      }
      throw error;
    }
  }

  /**
   * Deletes a customer
   * @param id - Customer ID
   * @returns Deleted customer
   * @throws NotFoundException if customer not found
   */
  async remove(id: string): Promise<CustomerResponseDto> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException('Invalid customer ID format');
      }

      const customer = await this.customerModel.findByIdAndDelete(id).lean().exec();
      
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${id}" not found`);
      }

      // Invalidate cache
      await this.invalidateCustomerCache(id);
      await this.invalidateCustomerListCache();

      return this.mapToResponseDto(customer);
    } catch (error) {
      this.logger.error(`Failed to delete customer ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Updates customer's loyalty points
   * @param id - Customer ID
   * @param points - Points to add (can be negative to subtract)
   * @returns Updated customer
   */
  async updateLoyaltyPoints(id: string, points: number): Promise<CustomerResponseDto> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException('Invalid customer ID format');
      }

      const customer = await this.customerModel
        .findByIdAndUpdate(
          id,
          {
            $inc: { loyaltyPoints: points },
            $set: { lastPurchaseAt: new Date() },
          },
          { new: true, runValidators: true },
        )
        .lean()
        .exec();

      if (!customer) {
        throw new NotFoundException(`Customer with ID "${id}" not found`);
      }

      // Invalidate cache
      await this.invalidateCustomerCache(id);
      await this.invalidateCustomerListCache();

      return this.mapToResponseDto(customer);
    } catch (error) {
      this.logger.error(
        `Failed to update loyalty points for customer ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Updates customer's total spent amount
   * @param id - Customer ID
   * @param amount - Amount to add to total spent
   * @returns Updated customer
   */
  async updateTotalSpent(id: string, amount: number): Promise<CustomerResponseDto> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException('Invalid customer ID format');
      }

      if (amount < 0) {
        throw new BadRequestException('Amount cannot be negative');
      }

      const customer = await this.customerModel
        .findByIdAndUpdate(
          id,
          {
            $inc: { totalSpent: amount },
            $set: { lastPurchaseAt: new Date() },
          },
          { new: true, runValidators: true },
        )
        .lean()
        .exec();

      if (!customer) {
        throw new NotFoundException(`Customer with ID "${id}" not found`);
      }

      // Invalidate cache
      await this.invalidateCustomerCache(id);
      await this.invalidateCustomerListCache();

      return this.mapToResponseDto(customer);
    } catch (error) {
      this.logger.error(
        `Failed to update total spent for customer ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Finds a customer by email
   * @param email - Customer email
   * @returns Customer if found
   */
  async findByEmail(email: string): Promise<CustomerResponseDto | null> {
    try {
      const customer = await this.customerModel
        .findOne({ email: email.toLowerCase().trim() })
        .lean()
        .exec();

      return customer ? this.mapToResponseDto(customer) : null;
    } catch (error) {
      this.logger.error(`Failed to find customer by email ${email}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Finds a customer by phone
   * @param phone - Customer phone
   * @returns Customer if found
   */
  async findByPhone(phone: string): Promise<CustomerResponseDto | null> {
    try {
      const customer = await this.customerModel
        .findOne({ phone: phone.trim() })
        .lean()
        .exec();

      return customer ? this.mapToResponseDto(customer) : null;
    } catch (error) {
      this.logger.error(`Failed to find customer by phone ${phone}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Builds filter query based on query parameters
   * @param filters - Filter parameters
   * @returns MongoDB filter query
   */
  private buildFilterQuery(filters: Partial<QueryCustomerDto>): any {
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

    if (filters.email) {
      query.email = filters.email.toLowerCase();
    }

    if (filters.minLoyaltyPoints !== undefined) {
      query.loyaltyPoints = { ...query.loyaltyPoints, $gte: filters.minLoyaltyPoints };
    }

    if (filters.maxLoyaltyPoints !== undefined) {
      query.loyaltyPoints = { ...query.loyaltyPoints, $lte: filters.maxLoyaltyPoints };
    }

    return query;
  }

  /**
   * Checks if customer with given email or phone already exists
   * @param email - Email to check
   * @param phone - Phone to check
   * @param excludeId - Customer ID to exclude (for updates)
   * @throws ConflictException if customer exists
   */
  private async checkExistingCustomer(
    email?: string,
    phone?: string,
    excludeId?: string,
  ): Promise<void> {
    if (!email && !phone) return;

    const query: any = { $or: [] };

    if (email) {
      query.$or.push({ email: email.toLowerCase().trim() });
    }

    if (phone) {
      query.$or.push({ phone: phone.trim() });
    }

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    if (query.$or.length > 0) {
      const existing = await this.customerModel.findOne(query).exec();
      if (existing) {
        const field = existing.email === email?.toLowerCase().trim() ? 'email' : 'phone';
        throw new ConflictException(`Customer with this ${field} already exists`);
      }
    }
  }

  /**
   * Maps customer document to response DTO
   * @param customer - Customer document
   * @returns CustomerResponseDto
   */
  private mapToResponseDto(customer: any): CustomerResponseDto {
    return plainToInstance(CustomerResponseDto, {
      ...customer,
      id: customer._id.toString(),
    });
  }

  /**
   * Invalidates cache for a specific customer
   * @param id - Customer ID
   */
  private async invalidateCustomerCache(id: string): Promise<void> {
    await this.cacheManager.del(`customer:${id}`);
  }

  /**
   * Invalidates cache for customer lists
   */
  private async invalidateCustomerListCache(): Promise<void> {
    const keys = this.cacheManager.stores.keys('customers:*');
    for (const key of keys) {
      await this.cacheManager.del(key);
    }
  }
}