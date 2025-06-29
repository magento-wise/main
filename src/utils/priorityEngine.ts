
export interface PriorityFactors {
  customerPlan: 'starter' | 'pro' | 'enterprise';
  customerLTV: number;
  urgencyLevel: 'low' | 'normal' | 'high' | 'urgent';
  hoursWaiting: number;
  retentionRisk: 'low' | 'medium' | 'high';
}

export const calculatePriorityScore = (factors: PriorityFactors): number => {
  let score = 50; // Base score

  // Plan tier scoring
  const planScores = {
    enterprise: 100,
    pro: 75,
    starter: 50
  };
  score = planScores[factors.customerPlan];

  // LTV bonus
  if (factors.customerLTV > 500) {
    score += 20;
  } else if (factors.customerLTV > 200) {
    score += 10;
  }

  // Urgency bonus
  const urgencyBonus = {
    urgent: 30,
    high: 15,
    normal: 0,
    low: -10
  };
  score += urgencyBonus[factors.urgencyLevel];

  // Time in queue bonus (1 point per hour, capped at 48)
  score += Math.min(Math.floor(factors.hoursWaiting), 48);

  // Retention risk bonus
  const retentionBonus = {
    high: 25,
    medium: 10,
    low: 0
  };
  score += retentionBonus[factors.retentionRisk];

  return Math.max(score, 0); // Ensure non-negative
};

export const getEstimatedWaitTime = (queuePosition: number, processingSpeedPerHour: number = 6): number => {
  if (processingSpeedPerHour === 0) return 0;
  return Math.ceil((queuePosition - 1) * (60 / processingSpeedPerHour)); // Returns minutes
};

export const formatWaitTime = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  } else if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
  } else {
    const days = Math.floor(minutes / 1440);
    const remainingHours = Math.floor((minutes % 1440) / 60);
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }
};
