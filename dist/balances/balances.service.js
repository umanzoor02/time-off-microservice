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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BalancesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const balance_entity_1 = require("./entities/balance.entity");
let BalancesService = class BalancesService {
    constructor(balanceRepository) {
        this.balanceRepository = balanceRepository;
    }
    async findAll() {
        return this.balanceRepository.find({
            order: {
                employeeId: 'ASC',
                locationId: 'ASC',
            },
        });
    }
    async getBalancesForEmployee(employeeId) {
        return this.balanceRepository.find({
            where: { employeeId },
            order: {
                locationId: 'ASC',
            },
        });
    }
    async getPrimaryBalanceForEmployee(employeeId) {
        return this.balanceRepository.findOne({
            where: { employeeId },
            order: {
                lastSyncedAt: 'DESC',
                locationId: 'ASC',
            },
        });
    }
    async upsertCacheEntries(entries) {
        const savedBalances = [];
        for (const entry of entries) {
            const existing = await this.balanceRepository.findOneBy({
                employeeId: entry.employeeId,
                locationId: entry.locationId,
            });
            const balance = existing ?? this.balanceRepository.create();
            balance.employeeId = entry.employeeId;
            balance.locationId = entry.locationId;
            balance.totalDays = entry.totalDays;
            balance.availableDays = entry.availableDays;
            balance.lastSyncedAt = entry.lastSyncedAt;
            savedBalances.push(await this.balanceRepository.save(balance));
        }
        return savedBalances;
    }
};
exports.BalancesService = BalancesService;
exports.BalancesService = BalancesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(balance_entity_1.Balance)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], BalancesService);
