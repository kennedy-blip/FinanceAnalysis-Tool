import { useState, useEffect, useCallback } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import {
  Wallet, TrendingUp, TrendingDown, PiggyBank, Calculator,
  Upload, Moon, Sun, Plus, Trash2, Settings, Brain,
  CreditCard, DollarSign, PieChart as PieIcon, BarChart3,
  FileText, Download, ChevronRight, AlertCircle, CheckCircle,
  Info, Lightbulb, X, Menu
} from 'lucide-react';
import { Transaction, Budget, Account, Theme, AIInsight } from './types';
import {
  initDB, getTransactions, addTransactions, deleteTransaction,
  getBudgets, addBudget, deleteBudget, getAccounts,
  clearTransactions
} from './utils/db';
import { parseFile } from './utils/parsers';
import {
  calculateCompoundInterest, calculateMortgage,
  formatCurrency, calculateInvestmentReturn
} from './utils/calculators';
import { getAIInsights } from './utils/ai';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6'];

const DEFAULT_BUDGETS: Budget[] = [
  { id: '1', category: 'Food & Dining', limit: 500, spent: 0, color: '#f97316' },
  { id: '2', category: 'Transportation', limit: 300, spent: 0, color: '#3b82f6' },
  { id: '3', category: 'Shopping', limit: 400, spent: 0, color: '#ec4899' },
  { id: '4', category: 'Utilities', limit: 200, spent: 0, color: '#eab308' },
  { id: '5', category: 'Entertainment', limit: 150, spent: 0, color: '#8b5cf6' },
];

const DEFAULT_ACCOUNTS: Account[] = [
  { id: '1', name: 'Checking Account', type: 'checking', balance: 5420.50, color: '#3b82f6' },
  { id: '2', name: 'Savings Account', type: 'savings', balance: 12500.00, color: '#22c55e' },
  { id: '3', name: 'Investment Portfolio', type: 'investment', balance: 28750.00, color: '#8b5cf6' },
];

type TabType = 'dashboard' | 'transactions' | 'budget' | 'calculators' | 'ai-insights' | 'settings';

function App() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>(DEFAULT_BUDGETS);
  const [accounts, setAccounts] = useState<Account[]>(DEFAULT_ACCOUNTS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [aiInsights, setAiInsights] = useState<{ insights: AIInsight[]; recommendations: string[]; summary: string } | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Calculator states
  const [calcType, setCalcType] = useState<'compound' | 'mortgage' | 'investment'>('compound');
  const [calcPrincipal, setCalcPrincipal] = useState('10000');
  const [calcRate, setCalcRate] = useState('7');
  const [calcYears, setCalcYears] = useState('10');
  const [calcCompound, setCalcCompound] = useState('12');
  const [calcMonthly, setCalcMonthly] = useState('100');
  const [calcDownPayment, setCalcDownPayment] = useState('20000');
  const [calcResult, setCalcResult] = useState<{
    principal: number;
    interest: number;
    total: number;
    schedule: { period: number; balance: number; interest: number }[];
  } | null>(null);

  // Budget form
  const [newBudget, setNewBudget] = useState({ category: '', limit: '' });
  const [showAddBudget, setShowAddBudget] = useState(false);

  // Transaction form
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [newTransaction, setNewTransaction] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: '',
    category: 'Other',
    type: 'expense' as 'income' | 'expense',
  });

  useEffect(() => {
    initDB().then(async () => {
      const txns = await getTransactions();
      const bgs = await getBudgets();
      const accts = await getAccounts();
      
      setTransactions(txns.length > 0 ? txns : generateSampleData());
      setBudgets(bgs.length > 0 ? bgs : DEFAULT_BUDGETS);
      setAccounts(accts.length > 0 ? accts : DEFAULT_ACCOUNTS);
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const generateSampleData = (): Transaction[] => {
    const categories = ['Food & Dining', 'Transportation', 'Shopping', 'Utilities', 'Entertainment', 'Healthcare', 'Income'];
    const descriptions: Record<string, string[]> = {
      'Food & Dining': ['Grocery Store', 'Restaurant Dinner', 'Coffee Shop', 'Fast Food', 'Food Delivery'],
      'Transportation': ['Gas Station', 'Uber Ride', 'Monthly Transit Pass', 'Car Maintenance'],
      'Shopping': ['Amazon Purchase', 'Clothing Store', 'Electronics', 'Home Goods'],
      'Utilities': ['Electric Bill', 'Water Bill', 'Internet', 'Phone Bill'],
      'Entertainment': ['Netflix', 'Spotify', 'Movie Tickets', 'Concert Tickets'],
      'Healthcare': ['Pharmacy', 'Doctor Visit', 'Health Insurance'],
      'Income': ['Salary Deposit', 'Freelance Payment', 'Dividend Income'],
    };

    const transactions: Transaction[] = [];
    const now = new Date();

    for (let i = 0; i < 50; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - Math.floor(Math.random() * 90));
      
      const isIncome = Math.random() < 0.2;
      const category = isIncome ? 'Income' : categories[Math.floor(Math.random() * (categories.length - 1))];
      const descs = descriptions[category];
      const description = descs[Math.floor(Math.random() * descs.length)];
      const amount = isIncome ? Math.floor(Math.random() * 3000) + 2000 : Math.floor(Math.random() * 200) + 10;

      transactions.push({
        id: `tx_${Date.now()}_${i}`,
        date: date.toISOString().split('T')[0],
        description,
        amount,
        category,
        type: isIncome ? 'income' : 'expense',
      });
    }

    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    let allTransactions: Transaction[] = [];
    let errors: string[] = [];

    for (const file of Array.from(files)) {
      const result = await parseFile(file);
      allTransactions = [...allTransactions, ...result.data];
      errors = [...errors, ...result.errors];
    }

    if (allTransactions.length > 0) {
      await addTransactions(allTransactions);
      const updatedTxns = await getTransactions();
      setTransactions(updatedTxns);
      setImportStatus({
        type: 'success',
        message: `Successfully imported ${allTransactions.length} transactions${errors.length > 0 ? ` with ${errors.length} warnings` : ''}.`,
      });
    } else {
      setImportStatus({
        type: 'error',
        message: errors[0] || 'No valid transactions found in the file.',
      });
    }

    setTimeout(() => setImportStatus(null), 5000);
    event.target.value = '';
  };

  const handleDeleteTransaction = async (id: string) => {
    await deleteTransaction(id);
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleAddTransaction = async () => {
    if (!newTransaction.description || !newTransaction.amount) return;
    
    const transaction: Transaction = {
      id: `tx_${Date.now()}`,
      date: newTransaction.date,
      description: newTransaction.description,
      amount: parseFloat(newTransaction.amount),
      category: newTransaction.category,
      type: newTransaction.type,
    };

    await addTransactions([transaction]);
    setTransactions(prev => [transaction, ...prev]);
    setShowAddTransaction(false);
    setNewTransaction({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      category: 'Other',
      type: 'expense',
    });
  };

  const handleAddBudget = async () => {
    if (!newBudget.category || !newBudget.limit) return;
    
    const budget: Budget = {
      id: `budget_${Date.now()}`,
      category: newBudget.category,
      limit: parseFloat(newBudget.limit),
      spent: transactions
        .filter(t => t.category === newBudget.category && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0),
      color: COLORS[budgets.length % COLORS.length],
    };

    await addBudget(budget);
    setBudgets(prev => [...prev, budget]);
    setShowAddBudget(false);
    setNewBudget({ category: '', limit: '' });
  };

  const handleDeleteBudget = async (id: string) => {
    await deleteBudget(id);
    setBudgets(prev => prev.filter(b => b.id !== id));
  };

  const handleCalculate = () => {
    const principal = parseFloat(calcPrincipal) || 0;
    const rate = parseFloat(calcRate) || 0;
    const years = parseFloat(calcYears) || 0;

    if (calcType === 'compound') {
      const compound = parseFloat(calcCompound) || 12;
      const monthly = parseFloat(calcMonthly) || 0;
      const result = calculateCompoundInterest(principal, rate, years, compound, monthly);
      setCalcResult(result);
    } else if (calcType === 'mortgage') {
      const down = parseFloat(calcDownPayment) || 0;
      const result = calculateMortgage(principal, rate, years, down);
      setCalcResult(result);
    } else if (calcType === 'investment') {
      const monthly = parseFloat(calcMonthly) || 0;
      const result = calculateInvestmentReturn(principal, monthly, years, rate);
      setCalcResult({
        principal: result.totalContributions,
        interest: result.totalInterest,
        total: result.nominal,
        schedule: [{ period: years, balance: result.nominal, interest: result.totalInterest }],
      });
    }
  };

  const loadAIInsights = useCallback(async () => {
    setLoadingAI(true);
    try {
      const result = await getAIInsights(transactions, budgets, apiKey);
      setAiInsights(result);
    } catch (error) {
      console.error('Failed to load AI insights:', error);
    }
    setLoadingAI(false);
  }, [transactions, budgets, apiKey]);

  useEffect(() => {
    if (activeTab === 'ai-insights' && !aiInsights) {
      loadAIInsights();
    }
  }, [activeTab, aiInsights, loadAIInsights]);

  // Computed values
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netSavings = totalIncome - totalExpenses;
  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  const categoryData = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      const existing = acc.find(item => item.name === t.category);
      if (existing) {
        existing.value += t.amount;
      } else {
        acc.push({ name: t.category, value: t.amount, color: COLORS[acc.length % COLORS.length] });
      }
      return acc;
    }, [] as { name: string; value: number; color: string }[]);

  const monthlyData = transactions.reduce((acc, t) => {
    const month = t.date.substring(0, 7);
    const existing = acc.find(item => item.month === month);
    if (existing) {
      if (t.type === 'income') existing.income += t.amount;
      else existing.expenses += t.amount;
    } else {
      acc.push({
        month,
        income: t.type === 'income' ? t.amount : 0,
        expenses: t.type === 'expense' ? t.amount : 0,
      });
    }
    return acc;
  }, [] as { month: string; income: number; expenses: number }[])
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(m => ({ ...m, savings: m.income - m.expenses }));

  // Update budget spent amounts
  const updatedBudgets = budgets.map(b => ({
    ...b,
    spent: transactions
      .filter(t => t.category === b.category && t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
  }));

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'tip': return <Lightbulb className="w-5 h-5 text-blue-500" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: BarChart3 },
    { id: 'transactions' as TabType, label: 'Transactions', icon: FileText },
    { id: 'budget' as TabType, label: 'Budget', icon: PieIcon },
    { id: 'calculators' as TabType, label: 'Calculators', icon: Calculator },
    { id: 'ai-insights' as TabType, label: 'AI Insights', icon: Brain },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  const categories = ['Food & Dining', 'Transportation', 'Shopping', 'Utilities', 'Entertainment', 'Healthcare', 'Housing', 'Income', 'Other'];

  return (
    <div className={`min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'bg-gray-950 text-white' : 'bg-gray-100 text-gray-900'}`}>
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800">
          <Menu className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
          FinanceFlow
        </h1>
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${theme === 'dark' ? 'bg-gray-900/95 backdrop-blur-xl' : 'bg-white/95 backdrop-blur-xl'} border-r border-gray-200 dark:border-gray-800`}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                FinanceFlow
              </h1>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="hidden lg:block p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>

            <nav className="space-y-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30'
                      : 'hover:bg-gray-200 dark:hover:bg-gray-800'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6">
            <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800/50' : 'bg-gray-100'}`}>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Balance</p>
              <p className="text-2xl font-bold">{formatCurrency(totalBalance)}</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto min-h-screen">
          {/* Import Status */}
          {importStatus && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
              importStatus.type === 'success' ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'
            }`}>
              {importStatus.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" />
              )}
              <span>{importStatus.message}</span>
              <button onClick={() => setImportStatus(null)} className="ml-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold">Financial Overview</h2>
                  <p className="text-gray-500 dark:text-gray-400">Track your income, expenses, and savings</p>
                </div>
                <label className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl cursor-pointer hover:opacity-90 transition-opacity">
                  <Upload className="w-5 h-5" />
                  <span>Import Data</span>
                  <input
                    type="file"
                    accept=".csv,.json,.xlsx,.xls,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    multiple
                  />
                </label>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Balance', value: formatCurrency(totalBalance), icon: Wallet, color: 'from-blue-500 to-cyan-500', change: '+12.5%' },
                  { label: 'Total Income', value: formatCurrency(totalIncome), icon: TrendingUp, color: 'from-green-500 to-emerald-500', change: '+8.2%' },
                  { label: 'Total Expenses', value: formatCurrency(totalExpenses), icon: TrendingDown, color: 'from-red-500 to-pink-500', change: '-3.1%' },
                  { label: 'Net Savings', value: formatCurrency(netSavings), icon: PiggyBank, color: 'from-purple-500 to-indigo-500', change: '+15.3%' },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'} transition-transform hover:scale-[1.02]`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color}`}>
                        <stat.icon className="w-6 h-6 text-white" />
                      </div>
                      <span className={`text-sm font-medium ${stat.change.startsWith('+') ? 'text-green-500' : 'text-red-500'}`}>
                        {stat.change}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Income vs Expenses Chart */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">Income vs Expenses</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={monthlyData}>
                      <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#e5e7eb'} />
                      <XAxis dataKey="month" stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                      <YAxis stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                          border: 'none',
                          borderRadius: '12px',
                          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                        }}
                        formatter={(value) => formatCurrency(Number(value) || 0)}
                      />
                      <Legend />
                      <Area type="monotone" dataKey="income" stroke="#22c55e" fillOpacity={1} fill="url(#colorIncome)" name="Income" />
                      <Area type="monotone" dataKey="expenses" stroke="#f43f5e" fillOpacity={1} fill="url(#colorExpenses)" name="Expenses" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Category Breakdown */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">Expense Categories</h3>
                  <div className="flex flex-col lg:flex-row items-center">
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                            border: 'none',
                            borderRadius: '12px',
                          }}
                          formatter={(value) => formatCurrency(Number(value) || 0)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-2 mt-4 lg:mt-0 lg:ml-4">
                      {categoryData.slice(0, 6).map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="truncate">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Transactions */}
              <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Recent Transactions</h3>
                  <button
                    onClick={() => setActiveTab('transactions')}
                    className="text-indigo-500 hover:text-indigo-400 flex items-center gap-1 text-sm"
                  >
                    View All <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3">
                  {transactions.slice(0, 5).map(tx => (
                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${tx.type === 'income' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                          {tx.type === 'income' ? (
                            <TrendingUp className="w-5 h-5 text-green-500" />
                          ) : (
                            <TrendingDown className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{tx.description}</p>
                          <p className="text-sm text-gray-500">{tx.category} • {tx.date}</p>
                        </div>
                      </div>
                      <p className={`font-semibold ${tx.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Accounts */}
              <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                <h3 className="text-lg font-semibold mb-4">Accounts</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {accounts.map(account => (
                    <div
                      key={account.id}
                      className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-indigo-500/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${account.color}20` }}>
                          <CreditCard className="w-5 h-5" style={{ color: account.color }} />
                        </div>
                        <div>
                          <p className="font-medium">{account.name}</p>
                          <p className="text-sm text-gray-500 capitalize">{account.type}</p>
                        </div>
                      </div>
                      <p className="text-xl font-bold">{formatCurrency(account.balance)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Transactions Tab */}
          {activeTab === 'transactions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold">Transactions</h2>
                  <p className="text-gray-500 dark:text-gray-400">Manage your financial transactions</p>
                </div>
                <div className="flex gap-2">
                  <label className="flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-800 rounded-xl cursor-pointer hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors">
                    <Upload className="w-5 h-5" />
                    <span>Import</span>
                    <input
                      type="file"
                      accept=".csv,.json,.xlsx,.xls,.pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                      multiple
                    />
                  </label>
                  <button
                    onClick={() => setShowAddTransaction(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Add Transaction Modal */}
              {showAddTransaction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                  <div className={`w-full max-w-md p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold">Add Transaction</h3>
                      <button onClick={() => setShowAddTransaction(false)}>
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setNewTransaction({ ...newTransaction, type: 'expense' })}
                          className={`flex-1 py-2 rounded-lg ${newTransaction.type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-200 dark:bg-gray-800'}`}
                        >
                          Expense
                        </button>
                        <button
                          onClick={() => setNewTransaction({ ...newTransaction, type: 'income' })}
                          className={`flex-1 py-2 rounded-lg ${newTransaction.type === 'income' ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-800'}`}
                        >
                          Income
                        </button>
                      </div>
                      <input
                        type="date"
                        value={newTransaction.date}
                        onChange={e => setNewTransaction({ ...newTransaction, date: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={newTransaction.description}
                        onChange={e => setNewTransaction({ ...newTransaction, description: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      />
                      <input
                        type="number"
                        placeholder="Amount"
                        value={newTransaction.amount}
                        onChange={e => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      />
                      <select
                        value={newTransaction.category}
                        onChange={e => setNewTransaction({ ...newTransaction, category: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      >
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <button
                        onClick={handleAddTransaction}
                        className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity"
                      >
                        Add Transaction
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Transactions List */}
              <div className={`rounded-2xl overflow-hidden ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className={theme === 'dark' ? 'bg-gray-800/50' : 'bg-gray-50'}>
                      <tr>
                        <th className="text-left p-4 font-medium">Date</th>
                        <th className="text-left p-4 font-medium">Description</th>
                        <th className="text-left p-4 font-medium">Category</th>
                        <th className="text-right p-4 font-medium">Amount</th>
                        <th className="text-center p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map(tx => (
                        <tr key={tx.id} className="border-t border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="p-4 text-sm">{tx.date}</td>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${tx.type === 'income' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                                {tx.type === 'income' ? (
                                  <TrendingUp className="w-4 h-4 text-green-500" />
                                ) : (
                                  <TrendingDown className="w-4 h-4 text-red-500" />
                                )}
                              </div>
                              {tx.description}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="px-3 py-1 rounded-full text-sm bg-gray-100 dark:bg-gray-800">
                              {tx.category}
                            </span>
                          </td>
                          <td className={`p-4 text-right font-semibold ${tx.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                            {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="p-2 rounded-lg hover:bg-red-500/20 text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Budget Tab */}
          {activeTab === 'budget' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold">Budget Tracker</h2>
                  <p className="text-gray-500 dark:text-gray-400">Monitor your spending against budgets</p>
                </div>
                <button
                  onClick={() => setShowAddBudget(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-5 h-5" />
                  <span>Add Budget</span>
                </button>
              </div>

              {/* Add Budget Modal */}
              {showAddBudget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                  <div className={`w-full max-w-md p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold">Add Budget</h3>
                      <button onClick={() => setShowAddBudget(false)}>
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-4">
                      <select
                        value={newBudget.category}
                        onChange={e => setNewBudget({ ...newBudget, category: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Category</option>
                        {categories.filter(c => c !== 'Income').map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        placeholder="Monthly Limit"
                        value={newBudget.limit}
                        onChange={e => setNewBudget({ ...newBudget, limit: e.target.value })}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={handleAddBudget}
                        className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity"
                      >
                        Add Budget
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Budget Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {updatedBudgets.map(budget => {
                  const percentage = Math.min((budget.spent / budget.limit) * 100, 100);
                  const isOver = budget.spent > budget.limit;
                  
                  return (
                    <div
                      key={budget.id}
                      className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: budget.color }} />
                          <h4 className="font-semibold">{budget.category}</h4>
                        </div>
                        <button
                          onClick={() => handleDeleteBudget(budget.id)}
                          className="p-1 rounded hover:bg-red-500/20 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mb-2 flex justify-between text-sm">
                        <span>{formatCurrency(budget.spent)} spent</span>
                        <span className={isOver ? 'text-red-500' : 'text-gray-500'}>
                          {formatCurrency(budget.limit)} limit
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${isOver ? 'bg-red-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-gray-500">
                        {isOver ? (
                          <span className="text-red-500">Over budget by {formatCurrency(budget.spent - budget.limit)}</span>
                        ) : (
                          `${formatCurrency(budget.limit - budget.spent)} remaining`
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Budget Overview Chart */}
              <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                <h3 className="text-lg font-semibold mb-4">Budget vs Actual Spending</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={updatedBudgets}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#e5e7eb'} />
                    <XAxis dataKey="category" stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                    <YAxis stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                        border: 'none',
                        borderRadius: '12px',
                      }}
formatter={(value) => formatCurrency(Number(value) || 0)}
                      />
                      <Legend />
                      <Bar dataKey="limit" fill="#6366f1" name="Budget" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="spent" fill="#ec4899" name="Spent" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Calculators Tab */}
          {activeTab === 'calculators' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold">Financial Calculators</h2>
                <p className="text-gray-500 dark:text-gray-400">Plan your financial future with predictive tools</p>
              </div>

              {/* Calculator Type Selector */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'compound', label: 'Compound Interest', icon: TrendingUp },
                  { id: 'mortgage', label: 'Mortgage', icon: DollarSign },
                  { id: 'investment', label: 'Investment', icon: PiggyBank },
                ].map(calc => (
                  <button
                    key={calc.id}
                    onClick={() => { setCalcType(calc.id as typeof calcType); setCalcResult(null); }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                      calcType === calc.id
                        ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                        : 'bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    <calc.icon className="w-5 h-5" />
                    <span>{calc.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Calculator Form */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">
                    {calcType === 'compound' ? 'Compound Interest Calculator' :
                     calcType === 'mortgage' ? 'Mortgage Calculator' : 'Investment Calculator'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        {calcType === 'mortgage' ? 'Home Price' : 'Initial Investment'}
                      </label>
                      <input
                        type="number"
                        value={calcPrincipal}
                        onChange={e => setCalcPrincipal(e.target.value)}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                        placeholder="10000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        {calcType === 'mortgage' ? 'Interest Rate (%)' : 'Expected Return (%)'}
                      </label>
                      <input
                        type="number"
                        value={calcRate}
                        onChange={e => setCalcRate(e.target.value)}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                        placeholder="7"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        {calcType === 'mortgage' ? 'Loan Term (Years)' : 'Time Period (Years)'}
                      </label>
                      <input
                        type="number"
                        value={calcYears}
                        onChange={e => setCalcYears(e.target.value)}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                        placeholder="10"
                      />
                    </div>
                    {calcType === 'compound' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium mb-2">Compound Frequency</label>
                          <select
                            value={calcCompound}
                            onChange={e => setCalcCompound(e.target.value)}
                            className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="1">Annually</option>
                            <option value="4">Quarterly</option>
                            <option value="12">Monthly</option>
                            <option value="365">Daily</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Monthly Contribution</label>
                          <input
                            type="number"
                            value={calcMonthly}
                            onChange={e => setCalcMonthly(e.target.value)}
                            className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                            placeholder="100"
                          />
                        </div>
                      </>
                    )}
                    {calcType === 'mortgage' && (
                      <div>
                        <label className="block text-sm font-medium mb-2">Down Payment</label>
                        <input
                          type="number"
                          value={calcDownPayment}
                          onChange={e => setCalcDownPayment(e.target.value)}
                          className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                          placeholder="20000"
                        />
                      </div>
                    )}
                    {calcType === 'investment' && (
                      <div>
                        <label className="block text-sm font-medium mb-2">Monthly Investment</label>
                        <input
                          type="number"
                          value={calcMonthly}
                          onChange={e => setCalcMonthly(e.target.value)}
                          className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                          placeholder="100"
                        />
                      </div>
                    )}
                    <button
                      onClick={handleCalculate}
                      className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity"
                    >
                      Calculate
                    </button>
                  </div>
                </div>

                {/* Results */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">Results</h3>
                  {calcResult ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                          <p className="text-sm text-gray-500">Total Value</p>
                          <p className="text-2xl font-bold text-indigo-500">{formatCurrency(calcResult.total)}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                          <p className="text-sm text-gray-500">Total Interest</p>
                          <p className="text-2xl font-bold text-green-500">{formatCurrency(calcResult.interest)}</p>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                        <p className="text-sm text-gray-500">Principal</p>
                        <p className="text-xl font-semibold">{formatCurrency(calcResult.principal)}</p>
                      </div>

                      {/* Growth Chart */}
                      {calcResult.schedule.length > 1 && (
                        <div>
                          <h4 className="font-medium mb-3">Growth Over Time</h4>
                          <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={calcResult.schedule}>
                              <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#e5e7eb'} />
                              <XAxis dataKey="period" stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                              <YAxis stroke={theme === 'dark' ? '#9ca3af' : '#6b7280'} tick={{ fontSize: 12 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                                  border: 'none',
                                  borderRadius: '12px',
                                }}
                                formatter={(value) => formatCurrency(Number(value) || 0)}
                              />
                              <Line type="monotone" dataKey="balance" stroke="#6366f1" strokeWidth={2} dot={false} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                      <Calculator className="w-16 h-16 mb-4" />
                      <p>Enter values and click Calculate to see results</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* AI Insights Tab */}
          {activeTab === 'ai-insights' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold">AI Financial Insights</h2>
                  <p className="text-gray-500 dark:text-gray-400">Get personalized financial advice powered by AI</p>
                </div>
                <button
                  onClick={loadAIInsights}
                  disabled={loadingAI}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Brain className={`w-5 h-5 ${loadingAI ? 'animate-pulse' : ''}`} />
                  <span>{loadingAI ? 'Analyzing...' : 'Refresh Insights'}</span>
                </button>
              </div>

              {/* API Key Input */}
              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-900/50 border border-gray-800' : 'bg-white shadow'}`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="flex-1 w-full">
                    <label className="block text-sm font-medium mb-2">Groq API Key (Optional)</label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={e => setApiKey(e.target.value)}
                      placeholder="Enter your Groq API key for enhanced AI insights"
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <p className="text-sm text-gray-500">Using: llama-3.1-8b-instant</p>
                </div>
              </div>

              {loadingAI ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-gray-500">Analyzing your financial data...</p>
                </div>
              ) : aiInsights ? (
                <>
                  {/* Summary */}
                  <div className={`p-6 rounded-2xl bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30`}>
                    <h3 className="text-lg font-semibold mb-2">Financial Summary</h3>
                    <p className="text-gray-600 dark:text-gray-300">{aiInsights.summary}</p>
                  </div>

                  {/* Insights */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiInsights.insights.map((insight, i) => (
                      <div
                        key={i}
                        className={`p-5 rounded-xl ${theme === 'dark' ? 'bg-gray-900/50 border border-gray-800' : 'bg-white shadow'}`}
                      >
                        <div className="flex items-start gap-3">
                          {getInsightIcon(insight.type)}
                          <div>
                            <h4 className="font-semibold mb-1">{insight.title}</h4>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{insight.message}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Recommendations */}
                  <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 border border-gray-800' : 'bg-white shadow'}`}>
                    <h3 className="text-lg font-semibold mb-4">Recommendations</h3>
                    <ul className="space-y-3">
                      {aiInsights.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-sm text-indigo-500">{i + 1}</span>
                          </div>
                          <span className="text-gray-600 dark:text-gray-300">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold">Settings</h2>
                <p className="text-gray-500 dark:text-gray-400">Customize your FinanceFlow experience</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Theme Settings */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">Appearance</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-3">Theme</label>
                      <div className="flex gap-3">
                        {[
                          { id: 'light', label: 'Light', icon: Sun },
                          { id: 'dark', label: 'Dark', icon: Moon },
                        ].map(t => (
                          <button
                            key={t.id}
                            onClick={() => setTheme(t.id as Theme)}
                            className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-xl transition-all ${
                              theme === t.id
                                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                                : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                          >
                            <t.icon className="w-5 h-5" />
                            <span>{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Settings */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">AI Configuration</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Groq API Key</label>
                      <input
                        type="password"
                        value={apiKey}
                        onChange={e => setApiKey(e.target.value)}
                        placeholder="Enter your Groq API key"
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500"
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Get your API key from <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:underline">console.groq.com</a>
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                      <p className="text-sm font-medium mb-1">Model</p>
                      <p className="text-gray-500">llama-3.1-8b-instant</p>
                    </div>
                  </div>
                </div>

                {/* Data Management */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">Data Management</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                      <div>
                        <p className="font-medium">Total Transactions</p>
                        <p className="text-sm text-gray-500">{transactions.length} records</p>
                      </div>
                      <button
                        onClick={async () => {
                          await clearTransactions();
                          setTransactions([]);
                        }}
                        className="px-4 py-2 bg-red-500/20 text-red-500 rounded-lg hover:bg-red-500/30 transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                    <label className="flex items-center justify-between p-4 rounded-xl bg-gray-100 dark:bg-gray-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                      <div>
                        <p className="font-medium">Import Data</p>
                        <p className="text-sm text-gray-500">CSV, JSON, Excel, or PDF</p>
                      </div>
                      <Upload className="w-5 h-5 text-gray-400" />
                      <input
                        type="file"
                        accept=".csv,.json,.xlsx,.xls,.pdf"
                        onChange={handleFileUpload}
                        className="hidden"
                        multiple
                      />
                    </label>
                    <button
                      onClick={() => {
                        const dataStr = JSON.stringify(transactions, null, 2);
                        const blob = new Blob([dataStr], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'transactions.json';
                        a.click();
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      <div>
                        <p className="font-medium">Export Data</p>
                        <p className="text-sm text-gray-500">Download as JSON</p>
                      </div>
                      <Download className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>
                </div>

                {/* About */}
                <div className={`p-6 rounded-2xl ${theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-gray-800' : 'bg-white shadow-lg'}`}>
                  <h3 className="text-lg font-semibold mb-4">About FinanceFlow</h3>
                  <div className="space-y-3 text-sm text-gray-500">
                    <p>FinanceFlow is a comprehensive personal finance dashboard that helps you track expenses, manage budgets, and plan your financial future.</p>
                    <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                      <p><strong>Version:</strong> 1.0.0</p>
                      <p><strong>Features:</strong> CSV/JSON/Excel Import, Budget Tracking, Financial Calculators, AI Insights</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
