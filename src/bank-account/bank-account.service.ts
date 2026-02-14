import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  BankAccount,
  BankAccountDocument,
} from './schemas/bank-account.schema';
import { CreateBankAccountDto } from './dto/create-bank-account.dto';
import { UpdateBankAccountDto } from './dto/update-bank-account.dto';

@Injectable()
export class BankAccountService {
  constructor(
    @InjectModel(BankAccount.name)
    private readonly bankAccountModel: Model<BankAccountDocument>,
  ) {}

  async create(dto: CreateBankAccountDto) {
    const exists = await this.bankAccountModel.findOne({
      bank: dto.bank,
      accountNumber: dto.accountNumber,
    });

    if (exists) {
      throw new BadRequestException(
        'Bank account already exists for this bank',
      );
    }

    if (dto.isDefault) {
      await this.bankAccountModel.updateMany(
        { bank: dto.bank },
        { isDefault: false },
      );
    }

    const account = await this.bankAccountModel.create({
      ...dto,
      currentBalance: dto.openingBalance ?? 0,
    });

    return account;
  }

  async findAll() {
    return this.bankAccountModel.find().lean();
  }

  async findOne(id: string) {
    const account = await this.bankAccountModel.findById(id);

    if (!account) {
      throw new NotFoundException('Bank account not found');
    }

    return account;
  }

  async update(id: string, dto: UpdateBankAccountDto) {
    const account = await this.findOne(id);

    if (dto.isDefault) {
      await this.bankAccountModel.updateMany(
        { bank: account.bank },
        { isDefault: false },
      );
    }

    Object.assign(account, dto);

    return account.save();
  }

  async closeAccount(id: string) {
    const account = await this.findOne(id);

    if (account.currentBalance !== 0) {
      throw new BadRequestException(
        'Cannot close account with non-zero balance',
      );
    }

    account.isActive = false;
    account.closedAt = new Date();

    return account.save();
  }

  async remove(id: string) {
    const account = await this.findOne(id);
    return account.deleteOne();
  }
}
