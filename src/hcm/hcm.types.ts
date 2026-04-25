export interface HcmBalanceRecord {
  employeeId: number;
  locationId: string;
  totalDays: number;
  availableDays: number;
  lastSyncedAt: Date;
}
