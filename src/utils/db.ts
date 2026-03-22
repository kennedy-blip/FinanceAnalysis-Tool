import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Transaction, Budget, Account, AppSettings } from '../types';

interface FinanceDB extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string; 'by-category': string };
  };
  budgets: {
    key: string;
    value: Budget;
    indexes: { 'by-category': string };
  };
  accounts: {
    key: string;
    value: Account;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

let db: IDBPDatabase<FinanceDB>;

export async function initDB(): Promise<IDBPDatabase<FinanceDB>> {
  if (db) return db;
  
  db = await openDB<FinanceDB>('finance-db', 1, {
    upgrade(database) {
      // Transactions store
      if (!database.objectStoreNames.contains('transactions')) {
        const txStore = database.createObjectStore('transactions', { keyPath: 'id' });
        txStore.createIndex('by-date', 'date');
        txStore.createIndex('by-category', 'category');
      }
      
      // Budgets store
      if (!database.objectStoreNames.contains('budgets')) {
        const budgetStore = database.createObjectStore('budgets', { keyPath: 'id' });
        budgetStore.createIndex('by-category', 'category');
      }
      
      // Accounts store
      if (!database.objectStoreNames.contains('accounts')) {
        database.createObjectStore('accounts', { keyPath: 'id' });
      }
      
      // Settings store
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'theme' });
      }
    },
  });
  
  return db;
}

// Transaction operations
export async function addTransaction(transaction: Transaction): Promise<void> {
  const database = await initDB();
  await database.put('transactions', transaction);
}

export async function addTransactions(transactions: Transaction[]): Promise<void> {
  const database = await initDB();
  const tx = database.transaction('transactions', 'readwrite');
  await Promise.all([
    ...transactions.map(t => tx.store.put(t)),
    tx.done
  ]);
}

export async function getTransactions(): Promise<Transaction[]> {
  const database = await initDB();
  return database.getAll('transactions');
}

export async function deleteTransaction(id: string): Promise<void> {
  const database = await initDB();
  await database.delete('transactions', id);
}

export async function clearTransactions(): Promise<void> {
  const database = await initDB();
  await database.clear('transactions');
}

// Budget operations
export async function addBudget(budget: Budget): Promise<void> {
  const database = await initDB();
  await database.put('budgets', budget);
}

export async function getBudgets(): Promise<Budget[]> {
  const database = await initDB();
  return database.getAll('budgets');
}

export async function deleteBudget(id: string): Promise<void> {
  const database = await initDB();
  await database.delete('budgets', id);
}

// Account operations
export async function addAccount(account: Account): Promise<void> {
  const database = await initDB();
  await database.put('accounts', account);
}

export async function getAccounts(): Promise<Account[]> {
  const database = await initDB();
  return database.getAll('accounts');
}

export async function deleteAccount(id: string): Promise<void> {
  const database = await initDB();
  await database.delete('accounts', id);
}

// Settings operations
export async function saveSettings(settings: AppSettings): Promise<void> {
  const database = await initDB();
  await database.put('settings', settings);
}

export async function getSettings(): Promise<AppSettings | undefined> {
  const database = await initDB();
  return database.get('settings', 'dark');
}
