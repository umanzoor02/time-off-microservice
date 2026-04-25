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
exports.SyncService = void 0;
const common_1 = require("@nestjs/common");
const balances_service_1 = require("../balances/balances.service");
const hcm_errors_1 = require("../hcm/errors/hcm.errors");
const hcm_service_1 = require("../hcm/hcm.service");
let SyncService = class SyncService {
    constructor(balancesService, hcmService) {
        this.balancesService = balancesService;
        this.hcmService = hcmService;
    }
    async syncFromHcm() {
        try {
            const balances = await this.hcmService.listBalances();
            await this.balancesService.upsertCacheEntries(balances);
            return {
                syncedCount: balances.length,
            };
        }
        catch (error) {
            if (error instanceof hcm_errors_1.HcmUnavailableError) {
                throw new common_1.ServiceUnavailableException(error.message);
            }
            throw error;
        }
    }
};
exports.SyncService = SyncService;
exports.SyncService = SyncService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [balances_service_1.BalancesService,
        hcm_service_1.HcmService])
], SyncService);
