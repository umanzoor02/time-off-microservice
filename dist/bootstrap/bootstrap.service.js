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
exports.BootstrapService = void 0;
const common_1 = require("@nestjs/common");
const balances_service_1 = require("../balances/balances.service");
const employees_service_1 = require("../employees/employees.service");
const hcm_service_1 = require("../hcm/hcm.service");
let BootstrapService = class BootstrapService {
    constructor(employeesService, balancesService, hcmService) {
        this.employeesService = employeesService;
        this.balancesService = balancesService;
        this.hcmService = hcmService;
    }
    async onModuleInit() {
        const employees = await this.employeesService.seedEmployees([
            'Amina Khan',
            'Bilal Ahmed',
            'Sara Noor',
        ]);
        let balances = await this.balancesService.findAll();
        if (balances.length === 0) {
            const now = new Date();
            balances = await this.balancesService.upsertCacheEntries([
                {
                    employeeId: employees[0].id,
                    locationId: 'PK-KHI',
                    totalDays: 20,
                    availableDays: 14,
                    lastSyncedAt: now,
                },
                {
                    employeeId: employees[1].id,
                    locationId: 'PK-LHE',
                    totalDays: 18,
                    availableDays: 9,
                    lastSyncedAt: now,
                },
                {
                    employeeId: employees[2].id,
                    locationId: 'PK-ISB',
                    totalDays: 22,
                    availableDays: 16,
                    lastSyncedAt: now,
                },
            ]);
        }
        await this.hcmService.seedBalances(balances.map((balance) => ({
            employeeId: balance.employeeId,
            locationId: balance.locationId,
            totalDays: balance.totalDays,
            availableDays: balance.availableDays,
            lastSyncedAt: balance.lastSyncedAt,
        })));
    }
};
exports.BootstrapService = BootstrapService;
exports.BootstrapService = BootstrapService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [employees_service_1.EmployeesService,
        balances_service_1.BalancesService,
        hcm_service_1.HcmService])
], BootstrapService);
