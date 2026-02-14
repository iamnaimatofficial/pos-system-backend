import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return '👋 Hello This is Waheed POS Backend!';
  }
}
