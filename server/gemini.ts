import { GoogleGenAI } from '@google/genai';
import { KhanakUserDatabase, getUserDb } from './db.js';

let aiClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export async function askKhanakAI(userQuery: string, userDb?: KhanakUserDatabase): Promise<string> {
  const activeDb = userDb || getUserDb('default');
  const overview = activeDb.getOverview();
  const budgets = activeDb.getBudgets();
  const goals = activeDb.getGoals();
  const transactions = activeDb.getTransactions({ limit: 5 });

  const financeContext = `
Current User: ${overview.user.name}
Total Liquid Balance: ₹${overview.metrics.totalBalance.toLocaleString('en-IN')}
Monthly Inflow: ₹${overview.metrics.monthlyIncome.toLocaleString('en-IN')}
Monthly Outflow: ₹${overview.metrics.monthlyExpenses.toLocaleString('en-IN')}
Monthly Surplus Savings: ₹${overview.metrics.monthlySavings.toLocaleString('en-IN')} (${overview.metrics.savingsRate}% savings rate)
Financial Health Score: ${overview.healthScore.score}/100 (${overview.healthScore.status})
Active Sinking Goals:
${goals.map((g) => `- ${g.title}: ₹${g.currentAmount.toLocaleString('en-IN')} / ₹${g.targetAmount.toLocaleString('en-IN')} (${g.percentage}%) [${g.targetDate}]`).join('\n')}
Active Budget Envelopes:
${budgets.map((b) => `- ${b.name}: ₹${b.spent.toLocaleString('en-IN')} spent of ₹${b.limit.toLocaleString('en-IN')} (${b.percentage}%)`).join('\n')}
Recent Transactions:
${transactions.map((t) => `- ${t.date} ${t.time}: ${t.merchant} (${t.category}) ₹${Math.abs(t.amount).toLocaleString('en-IN')}`).join('\n')}
`;

  const ai = getGenAI();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userQuery,
        config: {
          systemInstruction: `You are Khanak, ${overview.user.name}'s tactile, intelligent Personal Financial Copilot and Wealth Advisor.
Always answer with:
1. Direct, warm, punchy advice rooted in their real live numbers.
2. Specific INR amounts (₹) from their portfolio.
3. Realistic actionable recommendations without generic jargon.
4. Keep the response concise, formatted with clean markdown bullet points or short paragraphs.
Context:
${financeContext}`,
        },
      });

      if (response.text) {
        return response.text.trim();
      }
    } catch (error) {
      console.warn('Gemini API call encountered an error, falling back to local heuristic response:', error);
    }
  }

  // Smart heuristic fallback
  const q = userQuery.toLowerCase();
  if (q.includes('afford') || q.includes('buy') || q.includes('can i')) {
    return `Looking at your balance of ₹${overview.metrics.totalBalance.toLocaleString('en-IN')} and monthly surplus of ₹${overview.metrics.monthlySavings.toLocaleString('en-IN')}:
- Any discretionary purchase under ₹6,000 can be absorbed within this month's savings buffer.
- For items above ₹15,000, consider creating a dedicated sinking fund so you don't delay your primary goal (${goals[0]?.title || 'Savings Goal'}).
- Your emergency runway currently stands at ${(overview.metrics.totalBalance / Math.max(1, overview.metrics.monthlyExpenses)).toFixed(1)} months of living expenses.`;
  }

  if (q.includes('save') || q.includes('cut') || q.includes('expense') || q.includes('budget')) {
    return `Your top spending category is **${budgets[0]?.name || 'Food & Dining'}** (₹${(budgets[0]?.spent || 0).toLocaleString('en-IN')} / ₹${(budgets[0]?.limit || 0).toLocaleString('en-IN')}), followed by **${budgets[1]?.name || 'Shopping'}**.
- If you cap food delivery to ₹350 per order, you'll save ~₹2,200 this month.
- That surplus can accelerate your ${goals[0]?.title || 'primary goal'} significantly!`;
  }

  return `Here is your current financial snapshot, ${overview.user.name}:
- **Liquid Balance**: ₹${overview.metrics.totalBalance.toLocaleString('en-IN')}
- **Savings Rate**: ${overview.metrics.savingsRate}% (₹${overview.metrics.monthlySavings.toLocaleString('en-IN')} saved this month)
- **Top Goal**: ${goals[0]?.title || 'Emergency Fund'} is at ${goals[0]?.percentage || 0}% funded.
- **Runway**: ${(overview.metrics.totalBalance / Math.max(1, overview.metrics.monthlyExpenses)).toFixed(1)} months of coverage.
Keep your budget envelopes in check over the next week to finish the month green!`;
}
