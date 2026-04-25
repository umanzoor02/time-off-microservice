"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LockManagerService = void 0;
const common_1 = require("@nestjs/common");
let LockManagerService = class LockManagerService {
    constructor() {
        this.queues = new Map();
    }
    async runExclusive(key, work) {
        const previous = this.queues.get(key) ?? Promise.resolve();
        let releaseCurrent;
        const current = new Promise((resolve) => {
            releaseCurrent = resolve;
        });
        const next = previous.catch(() => undefined).then(() => current);
        this.queues.set(key, next);
        await previous.catch(() => undefined);
        try {
            return await work();
        }
        finally {
            releaseCurrent();
            if (this.queues.get(key) === next) {
                this.queues.delete(key);
            }
        }
    }
};
exports.LockManagerService = LockManagerService;
exports.LockManagerService = LockManagerService = __decorate([
    (0, common_1.Injectable)()
], LockManagerService);
