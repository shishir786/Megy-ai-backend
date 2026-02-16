export interface ReferralStatsDto {
  successfulReferrals: number;
  milestoneReached: boolean;
  totalCommissionEarned: number;
  extraReferralsBeyondTen: number;
}

export interface EnergyCardRemainingDto {
  remaining: number;
  total: number;
  sold: number;
}
