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
exports.TimeOffController = void 0;
const common_1 = require("@nestjs/common");
const create_time_off_request_dto_1 = require("./dto/create-time-off-request.dto");
const time_off_service_1 = require("./time-off.service");
let TimeOffController = class TimeOffController {
    constructor(timeOffService) {
        this.timeOffService = timeOffService;
    }
    async createRequest(createRequestDto) {
        return this.timeOffService.createRequest(createRequestDto);
    }
    async approveRequest(id) {
        return this.timeOffService.approveRequest(id);
    }
    async rejectRequest(id) {
        return this.timeOffService.rejectRequest(id);
    }
};
exports.TimeOffController = TimeOffController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_time_off_request_dto_1.CreateTimeOffRequestDto]),
    __metadata("design:returntype", Promise)
], TimeOffController.prototype, "createRequest", null);
__decorate([
    (0, common_1.Post)(':id/approve'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TimeOffController.prototype, "approveRequest", null);
__decorate([
    (0, common_1.Post)(':id/reject'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TimeOffController.prototype, "rejectRequest", null);
exports.TimeOffController = TimeOffController = __decorate([
    (0, common_1.Controller)('request'),
    __metadata("design:paramtypes", [time_off_service_1.TimeOffService])
], TimeOffController);
