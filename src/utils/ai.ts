import { Transaction, Budget } from '../types';

export interface AIInsight {
  type: 'warning' | 'tip' | 'success' | 'info';
  title: string;
  message: string;
}

export interface AIResponse {
  insights: AIInsight[];
  recommendations: string[];
  summary: string;
}

export async function getAIInsights(
  transactions: Transaction[],
  budgets: Budget[],
  apiKey: string
): Promise<AIResponse> {
  if (!apiKey) {
    return generateLocalInsights(transactions, budgets);
  }

  try {
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const categoryBreakdown = transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {} as Record<string, number>);

    const prompt = `Analyze this financial data and provide insights:

Total Income: $${totalIncome.toFixed(2)}
Total Expenses: $${totalExpenses.toFixed(2)}
Net Savings: $${(totalIncome - totalExpenses).toFixed(2)}
Savings Rate: ${totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome * 100).toFixed(1) : 0}%

Expense Breakdown:
${Object.entries(categoryBreakdown).map(([cat, amt]) => `- ${cat}: $${amt.toFixed(2)}`).join('\n')}

Budget Status:
${budgets.map(b => `- ${b.category}: $${b.spent.toFixed(2)} / $${b.limit.toFixed(2)}`).join('\n')}

Provide:
1. 3-5 key insights about spending patterns
2. 3-5 actionable recommendations
3. A brief overall summary

Format response as JSON with: { "insights": [{ "type": "warning|tip|success|info", "title": "...", "message": "..." }], "recommendations": ["..."], "summary": "..." }`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are a financial advisor. Provide helpful, actionable financial insights based on the data provided. Always respond with valid JSON.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      throw new Error('API request failed');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Fall through to local insights
    }
    
    return generateLocalInsights(transactions, budgets);
  } catch (error) {
    console.error('AI API error:', error);
    return generateLocalInsights(transactions, budgets);
  }
}

function generateLocalInsights(transactions: Transaction[], budgets: Budget[]): AIResponse {
  const insights: AIInsight[] = [];
  const recommendations: string[] = [];

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  // Savings rate insight
  if (savingsRate >= 20) {
    insights.push({
      type: 'success',
      title: 'Excellent Savings Rate',
      message: `You're saving ${savingsRate.toFixed(1)}% of your income. Keep up the great work!`,
    });
  } else if (savingsRate >= 10) {
    insights.push({
      type: 'info',
      title: 'Good Savings Rate',
      message: `You're saving ${savingsRate.toFixed(1)}% of your income. Consider aiming for 20% or more.`,
    });
  } else if (savingsRate > 0) {
    insights.push({
      type: 'warning',
      title: 'Low Savings Rate',
      message: `You're only saving ${savingsRate.toFixed(1)}% of your income. Try to reduce expenses.`,
    });
    recommendations.push('Review your subscriptions and cancel unused services');
    recommendations.push('Create a meal plan to reduce food expenses');
  } else {
    insights.push({
      type: 'warning',
      title: 'Negative Cash Flow',
      message: 'Your expenses exceed your income. Immediate action is needed.',
    });
    recommendations.push('List all expenses and identify non-essential spending');
    recommendations.push('Consider additional income sources');
  }

  // Category analysis
  const categoryBreakdown = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const sortedCategories = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b - a);

  if (sortedCategories.length > 0) {
    const [topCategory, topAmount] = sortedCategories[0];
    const percentage = totalExpenses > 0 ? (topAmount / totalExpenses) * 100 : 0;
    
    insights.push({
      type: 'info',
      title: 'Top Expense Category',
      message: `${topCategory} accounts for ${percentage.toFixed(1)}% of your expenses ($${topAmount.toFixed(2)}).`,
    });

    if (topCategory === 'Food & Dining' && percentage > 25) {
      recommendations.push('Consider cooking more meals at home to reduce food costs');
    }
    if (topCategory === 'Shopping' && percentage > 20) {
      recommendations.push('Implement a 24-hour rule before making non-essential purchases');
    }
  }

  // Budget alerts
  budgets.forEach(budget => {
    const percentage = (budget.spent / budget.limit) * 100;
    if (percentage >= 100) {
      insights.push({
        type: 'warning',
        title: `${budget.category} Budget Exceeded`,
        message: `You've spent $${budget.spent.toFixed(2)} of your $${budget.limit.toFixed(2)} budget.`,
      });
    } else if (percentage >= 80) {
      insights.push({
        type: 'warning',
        title: `${budget.category} Budget Warning`,
        message: `You've used ${percentage.toFixed(0)}% of your ${budget.category} budget.`,
      });
    }
  });

  if (recommendations.length === 0) {
    recommendations.push('Set up automatic transfers to your savings account');
    recommendations.push('Review and optimize your recurring subscriptions');
    recommendations.push('Consider investing in index funds for long-term growth');
  }

  const summary = savingsRate >= 20
    ? 'Your finances are in great shape! Continue your excellent saving habits and consider investing your surplus.'
    : savingsRate >= 10
    ? 'You\'re doing well, but there\'s room for improvement. Focus on reducing your top expense categories.'
    : 'Your finances need attention. Focus on increasing income and reducing non-essential expenses.';

  return { insights, recommendations, summary };
}
