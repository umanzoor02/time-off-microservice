"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HcmInsufficientBalanceError = exports.HcmUnavailableError = void 0;
class HcmUnavailableError extends Error {
    constructor(message = 'HCM service is temporarily unavailable.') {
        super(message);
        this.name = 'HcmUnavailableError';
    }
}
exports.HcmUnavailableError = HcmUnavailableError;
class HcmInsufficientBalanceError extends Error {
    constructor(balance) {
        super('Insufficient balance in HCM.');
        this.balance = balance;
        this.name = 'HcmInsufficientBalanceError';
    }
}
exports.HcmInsufficientBalanceError = HcmInsufficientBalanceError;
