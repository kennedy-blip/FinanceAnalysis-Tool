import { CalculatorResult, ScheduleItem } from '../types';

export function calculateCompoundInterest(
  principal: number,
  rate: number,
  time: number,
  compoundFrequency: number,
  monthlyContribution: number = 0
): CalculatorResult {
  const schedule: ScheduleItem[] = [];
  let balance = principal;
  let totalInterest = 0;
  
  const ratePerPeriod = rate / 100 / compoundFrequency;
  const totalPeriods = time * compoundFrequency;
  
  for (let period = 1; period <= totalPeriods; period++) {
    const interestEarned = balance * ratePerPeriod;
    balance += interestEarned + monthlyContribution;
    totalInterest += interestEarned;
    
    if (period % compoundFrequency === 0 || period === totalPeriods) {
      schedule.push({
        period: Math.ceil(period / compoundFrequency),
        payment: monthlyContribution * compoundFrequency,
        principal: principal + (monthlyContribution * period),
        interest: totalInterest,
        balance: balance,
      });
    }
  }
  
  return {
    principal,
    interest: totalInterest,
    total: balance,
    schedule,
  };
}

export function calculateMortgage(
  principal: number,
  annualRate: number,
  years: number,
  downPayment: number = 0
): CalculatorResult {
  const loanAmount = principal - downPayment;
  const monthlyRate = annualRate / 100 / 12;
  const numberOfPayments = years * 12;
  
  if (monthlyRate === 0) {
    const monthlyPayment = loanAmount / numberOfPayments;
    const schedule: ScheduleItem[] = [];
    let balance = loanAmount;
    
    for (let i = 1; i <= numberOfPayments; i++) {
      balance -= monthlyPayment;
      schedule.push({
        period: i,
        payment: monthlyPayment,
        principal: monthlyPayment,
        interest: 0,
        balance: Math.max(0, balance),
      });
    }
    
    return {
      principal: loanAmount,
      interest: 0,
      total: loanAmount,
      schedule: schedule.filter((_, i) => i % 12 === 0 || i === numberOfPayments - 1),
    };
  }
  
  const monthlyPayment =
    (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
    (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
  
  const schedule: ScheduleItem[] = [];
  let balance = loanAmount;
  let totalInterest = 0;
  
  for (let i = 1; i <= numberOfPayments; i++) {
    const interestPayment = balance * monthlyRate;
    const principalPayment = monthlyPayment - interestPayment;
    balance -= principalPayment;
    totalInterest += interestPayment;
    
    if (i % 12 === 0 || i === numberOfPayments) {
      schedule.push({
        period: i,
        payment: monthlyPayment,
        principal: loanAmount - Math.max(0, balance),
        interest: totalInterest,
        balance: Math.max(0, balance),
      });
    }
  }
  
  return {
    principal: loanAmount,
    interest: totalInterest,
    total: loanAmount + totalInterest,
    schedule,
  };
}

export function calculateInvestmentReturn(
  initialInvestment: number,
  monthlyContribution: number,
  years: number,
  expectedReturn: number,
  inflationRate: number = 2.5
): { nominal: number; real: number; totalContributions: number; totalInterest: number } {
  const monthlyRate = expectedReturn / 100 / 12;
  const monthlyInflation = inflationRate / 100 / 12;
  const months = years * 12;
  
  let nominalBalance = initialInvestment;
  let realBalance = initialInvestment;
  let totalContributions = initialInvestment;
  
  for (let i = 0; i < months; i++) {
    nominalBalance = (nominalBalance + monthlyContribution) * (1 + monthlyRate);
    realBalance = (realBalance + monthlyContribution) * ((1 + monthlyRate) / (1 + monthlyInflation));
    totalContributions += monthlyContribution;
  }
  
  return {
    nominal: nominalBalance,
    real: realBalance,
    totalContributions,
    totalInterest: nominalBalance - totalContributions,
  };
}

export function calculateLoanAffordability(
  monthlyIncome: number,
  monthlyExpenses: number,
  interestRate: number,
  years: number,
  debtToIncomeRatio: number = 0.36
): { maxLoan: number; maxPayment: number } {
  const maxMonthlyPayment = (monthlyIncome - monthlyExpenses) * debtToIncomeRatio;
  const monthlyRate = interestRate / 100 / 12;
  const numberOfPayments = years * 12;
  
  const maxLoan =
    (maxMonthlyPayment * (Math.pow(1 + monthlyRate, numberOfPayments) - 1)) /
    (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments));
  
  return {
    maxLoan: isFinite(maxLoan) ? maxLoan : 0,
    maxPayment: maxMonthlyPayment,
  };
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}K`;
  }
  return `$${amount.toFixed(0)}`;
}
