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
import * as argon2 from 'argon2';

import { CacheService, CacheKeys } from '../common/cache';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { PasswordService } from 'src/common/security/password.security';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,

    // ✅ Global cache service (shared across app)
    private readonly cacheService: CacheService,
  ) {}

  /**
   * ============================
   * CREATE USER
   * ============================
   */
  async create(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    try {
      await this.checkExistingUser(createUserDto.email, createUserDto.phone);

      const hashedPassword = await argon2.hash(createUserDto.password);

      console.log({ hashedPassword });

      const newUser = { ...createUserDto, passwordHash: hashedPassword };

      const user = await this.userModel.create(newUser);

      // ❌ Any list cache is now stale
      await this.cacheService.delByPattern('users:list:*');

      return this.mapToResponseDto(user.toObject());
    } catch (error) {
      this.logger.error(error.message, error.stack);

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ConflictException(`User with this ${field} already exists`);
      }
      throw error;
    }
  }

  /**
   * ============================
   * FIND ALL (PAGINATED + CACHED)
   * ============================
   */
  async findAll(query: QueryUserDto) {
    const cacheKey = CacheKeys.usersList(query);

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

    const [users, total] = await Promise.all([
      this.userModel
        .find(filterQuery)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filterQuery),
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
      data: users.map((u) => this.mapToResponseDto(u)),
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
  async findOne(id: string): Promise<UserResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const cacheKey = CacheKeys.user(id);

    // ✅ Cache-first
    const cached = await this.cacheService.get<UserResponseDto>(cacheKey);
    if (cached) return cached;

    const user = await this.userModel.findById(id).lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const response = this.mapToResponseDto(user);

    await this.cacheService.set(cacheKey, response, 300);

    return response;
  }

  /**
   * ============================
   * UPDATE USER
   * ============================
   */
  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (updateUserDto.email || updateUserDto.phone) {
      await this.checkExistingUser(
        updateUserDto.email,
        updateUserDto.phone,
        id,
      );
    }

    const user = await this.userModel
      .findByIdAndUpdate(id, updateUserDto, {
        new: true,
        runValidators: true,
      })
      .lean();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // ❌ Invalidate stale cache
    await this.cacheService.del(CacheKeys.user(id));
    await this.cacheService.delByPattern('users:list:*');

    return this.mapToResponseDto(user);
  }

  /**
   * ============================
   * DELETE USER
   * ============================
   */
  async remove(id: string): Promise<UserResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel.findByIdAndDelete(id).lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.cacheService.del(CacheKeys.user(id));
    await this.cacheService.delByPattern('users:list:*');

    return this.mapToResponseDto(user);
  }

  /**
   * ============================
   * HELPERS
   * ============================
   */

  private buildFilterQuery(filters: Partial<QueryUserDto>) {
    const query: any = {};

    if (filters.search) {
      query.$or = [
        { firstName: { $regex: filters.search, $options: 'i' } },
        { lastName: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
        { phone: { $regex: filters.search, $options: 'i' } },
      ];
    }

    // if (filters.role) {
    //   query.role = filters.role;
    // }

    // if (filters.isActive !== undefined) {
    //   query.isActive = filters.isActive;
    // }

    return query;
  }

  async findOneByIdentifier(identifier: string): Promise<UserDocument | null> {
    if (!identifier) return null;

    const value = identifier.trim();
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const isEmail = EMAIL_REGEX.test(value);

    const query = isEmail ? { email: value.toLowerCase() } : { phone: value };

    return this.userModel.findOne(query).select('+passwordHash').lean().exec();
  }

  async addSession(
    userId: string,
    session: {
      jti: string;
      expiresAt: Date;
      ip?: string;
      userAgent?: string;
    },
  ) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    // remove expired
    await this.userModel.updateOne(
      { _id: userId },
      {
        $pull: {
          sessions: { expiresAt: { $lt: new Date() } },
        },
      },
    );

    // add new session
    const result = await this.userModel.updateOne(
      { _id: userId },
      {
        $push: {
          sessions: {
            ...session,
            createdAt: new Date(),
            revoked: false,
          },
        },
        $set: { lastLoginAt: new Date() },
      },
    );

    if (result.matchedCount === 0) {
      throw new NotFoundException('User not found');
    }

    // Security-related → always invalidate user cache
    await this.cacheService.del(CacheKeys.user(userId));
  }

  async revokeSession(userId: string, jti: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const result = await this.userModel.updateOne(
      { _id: userId, 'sessions.jti': jti },
      {
        $set: {
          'sessions.$.revoked': true,
        },
      },
    );

    if (result.matchedCount === 0) {
      throw new NotFoundException('Session not found');
    }

    await this.cacheService.del(CacheKeys.user(userId));
  }

  async revokeAllSessions(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const result = await this.userModel.updateOne(
      { _id: userId },
      {
        $set: {
          'sessions.$[].revoked': true,
        },
      },
    );

    if (result.matchedCount === 0) {
      throw new NotFoundException('User not found');
    }

    await this.cacheService.del(CacheKeys.user(userId));
  }

  async incrementFailedAttempts(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const result = await this.userModel.updateOne(
      { _id: userId },
      {
        $inc: { failedLoginAttempts: 1 },
      },
    );

    if (result.matchedCount === 0) {
      throw new NotFoundException('User not found');
    }

    console.log({ result });

    await this.cacheService.del(CacheKeys.user(userId));
  }

  async resetFailedAttempts(userId: string) {
    if (!Types.ObjectId.isValid(userId)) return;

    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: { failedLoginAttempts: 0 },
      },
    );

    await this.cacheService.del(CacheKeys.user(userId));
  }

  private async checkExistingUser(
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

    const exists = await this.userModel.findOne(query);
    if (exists) {
      throw new ConflictException('User already exists');
    }
  }

  private mapToResponseDto(user: any): UserResponseDto {
    return plainToInstance(UserResponseDto, {
      ...user,
      id: user._id.toString(),
    });
  }
}
