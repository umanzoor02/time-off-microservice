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
exports.TimeOffService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const balances_service_1 = require("../balances/balances.service");
const balance_entity_1 = require("../balances/entities/balance.entity");
const time_off_status_enum_1 = require("../common/enums/time-off-status.enum");
const lock_manager_service_1 = require("../common/services/lock-manager.service");
const employees_service_1 = require("../employees/employees.service");
const hcm_errors_1 = require("../hcm/errors/hcm.errors");
const hcm_service_1 = require("../hcm/hcm.service");
const time_off_request_entity_1 = require("./entities/time-off-request.entity");
let TimeOffService = class TimeOffService {
    constructor(requestRepository, employeesService, balancesService, hcmService, lockManager, dataSource) {
        this.requestRepository = requestRepository;
        this.employeesService = employeesService;
        this.balancesService = balancesService;
        this.hcmService = hcmService;
        this.lockManager = lockManager;
        this.dataSource = dataSource;
    }
    async createRequest(createRequestDto) {
        const employee = await this.employeesService.findById(createRequestDto.employeeId);
        if (!employee) {
            throw new common_1.NotFoundException(`Employee ${createRequestDto.employeeId} does not exist.`);
        }
        const duplicatePendingRequest = await this.requestRepository.findOne({
            where: {
                employeeId: createRequestDto.employeeId,
                daysRequested: createRequestDto.daysRequested,
                status: time_off_status_enum_1.TimeOffStatus.Pending,
            },
            order: {
                createdAt: 'DESC',
            },
        });
        if (duplicatePendingRequest) {
            throw new common_1.ConflictException('A matching pending time-off request already exists.');
        }
        const request = this.requestRepository.create({
            employeeId: createRequestDto.employeeId,
            daysRequested: createRequestDto.daysRequested,
            status: time_off_status_enum_1.TimeOffStatus.Pending,
        });
        return this.requestRepository.save(request);
    }
    async approveRequest(id) {
        const existingRequest = await this.getRequestOrFail(id);
        return this.lockManager.runExclusive(`employee:${existingRequest.employeeId}`, async () => {
            const request = await this.getRequestOrFail(id);
            if (request.status !== time_off_status_enum_1.TimeOffStatus.Pending) {
                throw new common_1.ConflictException('Only pending requests can be approved.');
            }
            const cachedBalance = await this.resolveBalanceForEmployee(request.employeeId);
            const authoritativeBalance = await this.getAuthoritativeBalance(request.employeeId, cachedBalance.locationId);
            if (authoritativeBalance.availableDays < request.daysRequested) {
                await this.markRejectedAndRefreshBalance(id, authoritativeBalance);
                return this.getRequestOrFail(id);
            }
            try {
                const updatedBalance = await this.hcmService.deductBalance(request.employeeId, authoritativeBalance.locationId, request.daysRequested);
                await this.markApprovedAndRefreshBalance(id, updatedBalance);
                return this.getRequestOrFail(id);
            }
            catch (error) {
                if (error instanceof hcm_errors_1.HcmInsufficientBalanceError) {
                    await this.markRejectedAndRefreshBalance(id, error.balance);
                    return this.getRequestOrFail(id);
                }
                if (error instanceof hcm_errors_1.HcmUnavailableError) {
                    throw new common_1.ServiceUnavailableException(error.message);
                }
                throw error;
            }
        });
    }
    async rejectRequest(id) {
        const existingRequest = await this.getRequestOrFail(id);
        return this.lockManager.runExclusive(`employee:${existingRequest.employeeId}`, async () => {
            const request = await this.getRequestOrFail(id);
            if (request.status !== time_off_status_enum_1.TimeOffStatus.Pending) {
                throw new common_1.ConflictException('Only pending requests can be rejected.');
            }
            await this.requestRepository.update({ id }, { status: time_off_status_enum_1.TimeOffStatus.Rejected });
            return this.getRequestOrFail(id);
        });
    }
    async resolveBalanceForEmployee(employeeId) {
        const cachedBalance = await this.balancesService.getPrimaryBalanceForEmployee(employeeId);
        if (cachedBalance) {
            return cachedBalance;
        }
        const authoritativeBalances = await this.listAuthoritativeBalances(employeeId);
        if (authoritativeBalances.length === 0) {
            throw new common_1.NotFoundException(`No balance data exists for employee ${employeeId}.`);
        }
        await this.balancesService.upsertCacheEntries(authoritativeBalances);
        const refreshedBalance = await this.balancesService.getPrimaryBalanceForEmployee(employeeId);
        if (!refreshedBalance) {
            throw new common_1.NotFoundException(`No balance data exists for employee ${employeeId}.`);
        }
        return refreshedBalance;
    }
    async getAuthoritativeBalance(employeeId, locationId) {
        try {
            return await this.hcmService.getBalance(employeeId, locationId);
        }
        catch (error) {
            if (error instanceof hcm_errors_1.HcmUnavailableError) {
                throw new common_1.ServiceUnavailableException(error.message);
            }
            throw error;
        }
    }
    async listAuthoritativeBalances(employeeId) {
        try {
            return await this.hcmService.listBalancesForEmployee(employeeId);
        }
        catch (error) {
            if (error instanceof hcm_errors_1.HcmUnavailableError) {
                throw new common_1.ServiceUnavailableException(error.message);
            }
            throw error;
        }
    }
    async markApprovedAndRefreshBalance(requestId, balance) {
        await this.dataSource.transaction(async (manager) => {
            await this.persistBalanceSnapshot(manager, balance);
            await manager.getRepository(time_off_request_entity_1.TimeOffRequest).update({ id: requestId }, { status: time_off_status_enum_1.TimeOffStatus.Approved });
        });
    }
    async markRejectedAndRefreshBalance(requestId, balance) {
        await this.dataSource.transaction(async (manager) => {
            await this.persistBalanceSnapshot(manager, balance);
            await manager.getRepository(time_off_request_entity_1.TimeOffRequest).update({ id: requestId }, { status: time_off_status_enum_1.TimeOffStatus.Rejected });
        });
    }
    async persistBalanceSnapshot(manager, balanceSnapshot) {
        const balanceRepository = manager.getRepository(balance_entity_1.Balance);
        const existingBalance = await balanceRepository.findOneBy({
            employeeId: balanceSnapshot.employeeId,
            locationId: balanceSnapshot.locationId,
        });
        const balance = existingBalance ?? balanceRepository.create();
        balance.employeeId = balanceSnapshot.employeeId;
        balance.locationId = balanceSnapshot.locationId;
        balance.totalDays = balanceSnapshot.totalDays;
        balance.availableDays = balanceSnapshot.availableDays;
        balance.lastSyncedAt = balanceSnapshot.lastSyncedAt;
        await balanceRepository.save(balance);
    }
    async getRequestOrFail(id) {
        const request = await this.requestRepository.findOneBy({ id });
        if (!request) {
            throw new common_1.NotFoundException(`Time-off request ${id} does not exist.`);
        }
        return request;
    }
};
exports.TimeOffService = TimeOffService;
exports.TimeOffService = TimeOffService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(time_off_request_entity_1.TimeOffRequest)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        employees_service_1.EmployeesService,
        balances_service_1.BalancesService,
        hcm_service_1.HcmService,
        lock_manager_service_1.LockManagerService,
        typeorm_2.DataSource])
], TimeOffService);
