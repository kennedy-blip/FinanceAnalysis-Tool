import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Transaction } from '../types';

export interface ParseResult {
  success: boolean;
  data: Transaction[];
  errors: string[];
}

function generateId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function categorizeTransaction(description: string, amount: number): { category: string; type: 'income' | 'expense' } {
  const desc = description.toLowerCase();
  
  // Income patterns
  const incomePatterns = ['salary', 'payroll', 'deposit', 'dividend', 'interest', 'refund', 'income', 'payment received'];
  if (incomePatterns.some(p => desc.includes(p)) || amount > 0) {
    return { category: 'Income', type: 'income' };
  }
  
  // Expense categories
  if (desc.includes('grocery') || desc.includes('food') || desc.includes('restaurant') || desc.includes('cafe')) {
    return { category: 'Food & Dining', type: 'expense' };
  }
  if (desc.includes('gas') || desc.includes('fuel') || desc.includes('uber') || desc.includes('lyft') || desc.includes('transport')) {
    return { category: 'Transportation', type: 'expense' };
  }
  if (desc.includes('amazon') || desc.includes('walmart') || desc.includes('target') || desc.includes('shop')) {
    return { category: 'Shopping', type: 'expense' };
  }
  if (desc.includes('electric') || desc.includes('water') || desc.includes('internet') || desc.includes('phone') || desc.includes('utility')) {
    return { category: 'Utilities', type: 'expense' };
  }
  if (desc.includes('rent') || desc.includes('mortgage') || desc.includes('hoa')) {
    return { category: 'Housing', type: 'expense' };
  }
  if (desc.includes('netflix') || desc.includes('spotify') || desc.includes('subscription') || desc.includes('membership')) {
    return { category: 'Entertainment', type: 'expense' };
  }
  if (desc.includes('doctor') || desc.includes('pharmacy') || desc.includes('hospital') || desc.includes('health')) {
    return { category: 'Healthcare', type: 'expense' };
  }
  
  return { category: 'Other', type: 'expense' };
}

function normalizeRecord(record: Record<string, unknown>): Partial<Transaction> {
  const normalized: Partial<Transaction> = {};
  
  // Try to find date field
  const dateFields = ['date', 'Date', 'DATE', 'transaction_date', 'Transaction Date', 'posted_date'];
  for (const field of dateFields) {
    if (record[field]) {
      normalized.date = new Date(record[field] as string).toISOString().split('T')[0];
      break;
    }
  }
  
  // Try to find description field
  const descFields = ['description', 'Description', 'DESCRIPTION', 'memo', 'Memo', 'details', 'Details', 'narrative'];
  for (const field of descFields) {
    if (record[field]) {
      normalized.description = String(record[field]);
      break;
    }
  }
  
  // Try to find amount field
  const amountFields = ['amount', 'Amount', 'AMOUNT', 'value', 'Value', 'debit', 'Debit', 'credit', 'Credit'];
  for (const field of amountFields) {
    if (record[field] !== undefined) {
      let amount = parseFloat(String(record[field]).replace(/[^0-9.-]/g, ''));
      if (!isNaN(amount)) {
        normalized.amount = amount;
        break;
      }
    }
  }
  
  // Try separate debit/credit columns
  if (normalized.amount === undefined) {
    const debit = record['debit'] || record['Debit'] || record['DEBIT'];
    const credit = record['credit'] || record['Credit'] || record['CREDIT'];
    
    if (debit !== undefined && parseFloat(String(debit)) > 0) {
      normalized.amount = -Math.abs(parseFloat(String(debit)));
    } else if (credit !== undefined && parseFloat(String(credit)) > 0) {
      normalized.amount = Math.abs(parseFloat(String(credit)));
    }
  }
  
  return normalized;
}

export async function parseCSV(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const transactions: Transaction[] = [];
        const errors: string[] = [];
        
        results.data.forEach((row, index) => {
          const normalized = normalizeRecord(row as Record<string, unknown>);
          
          if (!normalized.date || !normalized.description || normalized.amount === undefined) {
            errors.push(`Row ${index + 1}: Missing required fields`);
            return;
          }
          
          const { category } = categorizeTransaction(normalized.description, normalized.amount);
          
          transactions.push({
            id: generateId(),
            date: normalized.date,
            description: normalized.description,
            amount: Math.abs(normalized.amount),
            category,
            type: normalized.amount >= 0 ? 'income' : 'expense',
          });
        });
        
        resolve({ success: true, data: transactions, errors });
      },
      error: (error) => {
        resolve({ success: false, data: [], errors: [error.message] });
      },
    });
  });
}

export async function parseJSON(file: File): Promise<ParseResult> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const transactions: Transaction[] = [];
    const errors: string[] = [];
    
    const items = Array.isArray(data) ? data : [data];
    
    items.forEach((item, index) => {
      const normalized = normalizeRecord(item);
      
      if (!normalized.date || !normalized.description || normalized.amount === undefined) {
        errors.push(`Item ${index + 1}: Missing required fields`);
        return;
      }
      
      const { category } = categorizeTransaction(normalized.description, normalized.amount);
      
      transactions.push({
        id: generateId(),
        date: normalized.date,
        description: normalized.description,
        amount: Math.abs(normalized.amount),
        category,
        type: normalized.amount >= 0 ? 'income' : 'expense',
      });
    });
    
    return { success: true, data: transactions, errors };
  } catch (error) {
    return { success: false, data: [], errors: [(error as Error).message] };
  }
}

export async function parseExcel(file: File): Promise<ParseResult> {
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    
    const transactions: Transaction[] = [];
    const errors: string[] = [];
    
    // Process first sheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);
    
    data.forEach((row, index) => {
      const normalized = normalizeRecord(row as Record<string, unknown>);
      
      if (!normalized.date || !normalized.description || normalized.amount === undefined) {
        errors.push(`Row ${index + 1}: Missing required fields`);
        return;
      }
      
      const { category } = categorizeTransaction(normalized.description, normalized.amount);
      
      transactions.push({
        id: generateId(),
        date: normalized.date,
        description: normalized.description,
        amount: Math.abs(normalized.amount),
        category,
        type: normalized.amount >= 0 ? 'income' : 'expense',
      });
    });
    
    return { success: true, data: transactions, errors };
  } catch (error) {
    return { success: false, data: [], errors: [(error as Error).message] };
  }
}

export async function parsePDF(file: File): Promise<ParseResult> {
  // PDF parsing is complex - we'll provide a simple text extraction fallback
  try {
    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());
    
    const transactions: Transaction[] = [];
    const errors: string[] = ['PDF parsing is limited. For best results, use CSV or Excel format.'];
    
    // Try to extract transaction-like patterns
    const datePattern = /\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/;
    const amountPattern = /-?\$?[\d,]+\.\d{2}/g;
    
    lines.forEach((line) => {
      const dateMatch = line.match(datePattern);
      const amountMatches = line.match(amountPattern);
      
      if (dateMatch && amountMatches) {
        const amount = parseFloat(amountMatches[0].replace(/[$,]/g, ''));
        const description = line.replace(datePattern, '').replace(amountPattern, '').trim();
        
        if (description && !isNaN(amount)) {
          const { category } = categorizeTransaction(description, amount);
          
          transactions.push({
            id: generateId(),
            date: new Date(dateMatch[0]).toISOString().split('T')[0],
            description: description.substring(0, 100),
            amount: Math.abs(amount),
            category,
            type: amount >= 0 ? 'income' : 'expense',
          });
        }
      }
    });
    
    return { success: true, data: transactions, errors };
  } catch (error) {
    return { success: false, data: [], errors: ['Unable to parse PDF. Please use CSV or Excel format.'] };
  }
}

export async function parseFile(file: File): Promise<ParseResult> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'csv':
      return parseCSV(file);
    case 'json':
      return parseJSON(file);
    case 'xlsx':
    case 'xls':
      return parseExcel(file);
    case 'pdf':
      return parsePDF(file);
    default:
      return { success: false, data: [], errors: [`Unsupported file format: ${extension}`] };
  }
}
