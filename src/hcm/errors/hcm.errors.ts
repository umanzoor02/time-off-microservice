import { HcmBalanceRecord } from '../hcm.types';

export class HcmUnavailableError extends Error {
  constructor(message = 'HCM service is temporarily unavailable.') {
    super(message);
    this.name = 'HcmUnavailableError';
  }
}

export class HcmInsufficientBalanceError extends Error {
  constructor(public readonly balance: HcmBalanceRecord) {
    super('Insufficient balance in HCM.');
    this.name = 'HcmInsufficientBalanceError';
  }
}
