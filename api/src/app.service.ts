import { Injectable } from '@nestjs/common';
import { readCodeHash } from './common/code-hash';

export interface ApiStatusInfo {
  readonly service: string;
  readonly status: string;
  readonly timestamp: string;
  readonly codeHash: string;
}

@Injectable()
export class AppService {
  getInfo(): ApiStatusInfo {
    return {
      service: 'ibid-website-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
      codeHash: readCodeHash(process.cwd()),
    };
  }
}
