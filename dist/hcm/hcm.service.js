"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HcmService = void 0;
const common_1 = require("@nestjs/common");
const lock_manager_service_1 = require("../common/services/lock-manager.service");
const hcm_errors_1 = require("./errors/hcm.errors");
let HcmService = class HcmService {
    constructor(lockManager) {
        this.lockManager = lockManager;
        this.balances = new Map();
        this.failureRate = 0.2;
    }
    setFailureRate(failureRate) {
        this.failureRate = Math.max(0, Math.min(1, failureRate));
    }
    async seedBalances(records) {
        this.balances.clear();
        for (const record of records) {
            this.balances.set(this.buildKey(record.employeeId, record.locationId), {
                ...record,
                lastSyncedAt: new Date(record.lastSyncedAt),
            });
        }
    }
    async listBalances() {
        await this.maybeFail('list balances');
        return Array.from(this.balances.values()).map((balance) => this.cloneBalance(balance));
    }
    async listBalancesForEmployee(employeeId) {
        await this.maybeFail('list employee balances');
        return Array.from(this.balances.values())
            .filter((balance) => balance.employeeId === employeeId)
            .map((balance) => this.cloneBalance(balance));
    }
    async getBalance(employeeId, locationId) {
        await this.maybeFail('get balance');
        const balance = this.balances.get(this.buildKey(employeeId, locationId));
        if (!balance) {
            throw new common_1.NotFoundException(`No HCM balance exists for employee ${employeeId} at ${locationId}.`);
        }
        return this.cloneBalance(balance);
    }
    async deductBalance(employeeId, locationId, daysRequested) {
        await this.maybeFail('deduct balance');
        return this.lockManager.runExclusive(`hcm:${this.buildKey(employeeId, locationId)}`, async () => {
            const key = this.buildKey(employeeId, locationId);
            const balance = this.balances.get(key);
            if (!balance) {
                throw new common_1.NotFoundException(`No HCM balance exists for employee ${employeeId} at ${locationId}.`);
            }
            if (balance.availableDays < daysRequested) {
                throw new hcm_errors_1.HcmInsufficientBalanceError(this.cloneBalance(balance));
            }
            const updated = {
                ...balance,
                availableDays: Number((balance.availableDays - daysRequested).toFixed(2)),
                lastSyncedAt: new Date(),
            };
            this.balances.set(key, updated);
            return this.cloneBalance(updated);
        });
    }
    async maybeFail(operation) {
        if (Math.random() < this.failureRate) {
            throw new hcm_errors_1.HcmUnavailableError(`HCM failed to ${operation}.`);
        }
    }
    buildKey(employeeId, locationId) {
        return `${employeeId}:${locationId}`;
    }
    cloneBalance(balance) {
        return {
            ...balance,
            lastSyncedAt: new Date(balance.lastSyncedAt),
        };
    }
};
exports.HcmService = HcmService;
exports.HcmService = HcmService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [lock_manager_service_1.LockManagerService])
], HcmService);
