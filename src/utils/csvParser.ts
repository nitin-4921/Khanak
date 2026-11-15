import { STANDARD_CATEGORIES } from '../types';

export interface ParsedRawRow {
  date?: string;
  description?: string;
  debit?: number | null;
  credit?: number | null;
  amount?: number | null;
  type?: string;
  reference?: string;
  balance?: number | null;
  raw: Record<string, any>;
  rowIndex: number;
}

export interface NormalizedImportTransaction {
  id: string;
  date: string;
  rawDate: string;
  description: string;
  merchant: string;
  amount: number; // positive = income, negative = expense, or transfer with sign
  type: 'income' | 'expense' | 'transfer';
  category: string;
  referenceNumber?: string;
  balance?: number;
  selected: boolean;
  isValid: boolean;
  validationError?: string;
  isDuplicate?: boolean;
  fingerprint: string;
  originalRow: Record<string, any>;
}

export interface ParseResult {
  transactions: NormalizedImportTransaction[];
  detectedColumns?: Record<string, string>;
  availableColumns?: string[];
  totalRows: number;
  validRows: number;
  errorRows: number;
  warnings: string[];
  fileType: 'csv' | 'pdf';
  isScanned?: boolean;
  requiresColumnMapping?: boolean;
}

// 1. Robust CSV Parsing Engine supporting RFC 4180
export function parseCSV(content: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines: string[] = [];
  let currentLine = '';
  let insideQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const nextChar = content[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentLine += '"';
        i++; // skip escaped quote
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      if (currentLine.trim().length > 0) {
        lines.push(currentLine);
      }
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  if (currentLine.trim().length > 0) {
    lines.push(currentLine);
  }

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const parseLine = (line: string): string[] => {
    const entries: string[] = [];
    let entry = '';
    let inQuote = false;

    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      const nc = line[j + 1];

      if (c === '"') {
        if (inQuote && nc === '"') {
          entry += '"';
          j++;
        } else {
          inQuote = !inQuote;
        }
      } else if (c === ',' && !inQuote) {
        entries.push(entry.trim());
        entry = '';
      } else {
        entry += c;
      }
    }
    entries.push(entry.trim());
    return entries;
  };

  // Find the header line (first line that has recognizable financial column keywords or longest row)
  let headerIndex = 0;
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const parsed = parseLine(lines[i]).map(c => c.toLowerCase());
    const matchCount = parsed.filter(c =>
      c.includes('date') || c.includes('desc') || c.includes('amount') || c.includes('narration') ||
      c.includes('debit') || c.includes('credit') || c.includes('balance') || c.includes('particulars')
    ).length;
    if (matchCount >= 2) {
      headerIndex = i;
      break;
    }
  }

  const rawHeaders = parseLine(lines[headerIndex]);
  const cleanHeaders = rawHeaders.map((h, idx) => h.replace(/^["']|["']$/g, '').trim() || `col_${idx + 1}`);

  const rows: Record<string, string>[] = [];
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    if (values.every(v => v.trim() === '')) continue;

    const rowObj: Record<string, string> = {};
    cleanHeaders.forEach((header, index) => {
      rowObj[header] = (values[index] || '').replace(/^["']|["']$/g, '').trim();
    });
    rows.push(rowObj);
  }

  return { headers: cleanHeaders, rows };
}

// 2. Column Auto-Detection
export function detectColumnMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  headers.forEach(h => {
    const c = clean(h);
    // Date
    if (!mapping.date && (c.includes('date') || (c.includes('txn') && c.includes('date')) || c === 'dt' || c === 'valuedate')) {
      mapping.date = h;
    }
    // Description / Narration
    else if (!mapping.description && (
      c.includes('narration') || c.includes('description') || c.includes('particular') ||
      c.includes('remark') || c.includes('details') || c.includes('memo') || c.includes('payee') || c.includes('merchant')
    )) {
      mapping.description = h;
    }
    // Debit
    else if (!mapping.debit && (c.includes('debit') || c.includes('withdrawal') || c === 'dr' || c.includes('moneyout') || c.includes('spent'))) {
      mapping.debit = h;
    }
    // Credit
    else if (!mapping.credit && (c.includes('credit') || c.includes('deposit') || c === 'cr' || c.includes('moneyin') || c.includes('received'))) {
      mapping.credit = h;
    }
    // Amount
    else if (!mapping.amount && (c.includes('amount') || c === 'amt' || c.includes('txnamount') || c.includes('netamount'))) {
      mapping.amount = h;
    }
    // Type
    else if (!mapping.type && (c === 'type' || c.includes('txntype') || c.includes('transactiontype') || c === 'crdr' || c === 'drcr')) {
      mapping.type = h;
    }
    // Reference Number
    else if (!mapping.reference && (c.includes('ref') || c.includes('utr') || c.includes('cheque') || c.includes('chq') || c.includes('txnid') || c.includes('urn'))) {
      mapping.reference = h;
    }
    // Balance
    else if (!mapping.balance && (c.includes('balance') || c.includes('bal') || c.includes('closingbalance') || c.includes('runbal'))) {
      mapping.balance = h;
    }
  });

  return mapping;
}

// 3. Number and Date Normalization
export function parseFinancialAmount(val: any): number | null {
  if (val === undefined || val === null) return null;
  let str = String(val).trim();
  if (!str) return null;

  // Remove currency symbols & whitespace
  str = str.replace(/[₹$€£\s]/g, '');

  // Parentheses indicate negative: (1,234.50) -> -1234.50
  let isNegative = false;
  if (/^\(.*\)$/.test(str)) {
    isNegative = true;
    str = str.replace(/[()]/g, '');
  }

  // Handle trailing CR/DR
  if (/\bdr\b/i.test(str)) {
    isNegative = true;
    str = str.replace(/\bdr\b/gi, '').trim();
  } else if (/\bcr\b/i.test(str)) {
    str = str.replace(/\bcr\b/gi, '').trim();
  }

  // Handle negative sign
  if (str.startsWith('-')) {
    isNegative = true;
    str = str.slice(1).trim();
  }

  // Remove commas (supporting both 1,000,000.00 and Indian 1,00,000.00)
  str = str.replace(/,/g, '');

  const num = parseFloat(str);
  if (isNaN(num)) return null;
  return isNegative ? -Math.abs(num) : num;
}

export function parseFinancialDate(val: any): { formatted: string; iso: string; isValid: boolean } {
  if (!val) return { formatted: '', iso: '', isValid: false };
  const str = String(val).trim();
  if (!str) return { formatted: '', iso: '', isValid: false };

  // Common Indian and International formats
  // 1. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        formatted: `${day} ${months[month - 1]} ${year}`,
        iso,
        isValid: !isNaN(d.getTime()),
      };
    }
  }

  // 2. YYYY-MM-DD (ISO)
  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        formatted: `${day} ${months[month - 1]} ${year}`,
        iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        isValid: !isNaN(d.getTime()),
      };
    }
  }

  // 3. DD-MMM-YYYY (e.g. 15-Jan-2025 or 15 Jan 2025)
  const dMmmYMatch = str.match(/^(\d{1,2})[-/\s]+([a-zA-Z]{3,9})[-/\s]+(\d{2,4})$/);
  if (dMmmYMatch) {
    const day = parseInt(dMmmYMatch[1], 10);
    const mStr = dMmmYMatch[2].slice(0, 3).toLowerCase();
    let year = parseInt(dMmmYMatch[3], 10);
    if (year < 100) year += 2000;

    const mLookup: Record<string, number> = {
      jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
      jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
    };
    const month = mLookup[mStr];
    if (month) {
      const d = new Date(year, month - 1, day);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        formatted: `${day} ${months[month - 1]} ${year}`,
        iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        isValid: !isNaN(d.getTime()),
      };
    }
  }

  // Fallback to JS Date parser
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const day = parsed.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = parsed.getMonth();
    const year = parsed.getFullYear();
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return {
      formatted: `${day} ${months[month]} ${year}`,
      iso,
      isValid: true,
    };
  }

  return { formatted: str, iso: '', isValid: false };
}

// 4. Merchant Extraction
export function cleanMerchantName(description: string): string {
  if (!description) return 'Unknown Merchant';
  let clean = description.trim();

  // Strip common bank prefixes: UPI/..., POS/..., NEFT-..., RTGS-..., IMPS-...
  clean = clean.replace(/^(?:UPI|POS|NEFT|RTGS|IMPS|ACH|NACH|BILLDESK|PAYTM|RAZORPAY|CC|DEBIT|CREDIT)[-/\s:]+/i, '');
  clean = clean.replace(/\b(?:REF|UTR|CHQ|NO|TXN|ID)\s*[:#-]?\s*[a-zA-Z0-9]+\b/gi, '');

  // Strip trailing dates/times or long ref numbers
  clean = clean.replace(/\d{8,}/g, '');
  clean = clean.replace(/[-/]{2,}/g, ' ');

  // Take first meaningful segment
  const parts = clean.split(/[/\\@\-–:]/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 0 && parts[0].length >= 2) {
    clean = parts[0];
  }

  clean = clean.replace(/[^a-zA-Z0-9\s.&'-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length < 2) {
    clean = description.slice(0, 30).trim() || 'Merchant';
  }

  return clean.slice(0, 35);
}

// 5. Intelligent Rule-Based Auto-Categorization
export function autoCategorize(
  description: string,
  amount: number,
  isCredit: boolean = false,
  typeHint?: string
): { category: string; type: 'income' | 'expense' | 'transfer' } {
  const desc = (description || '').toLowerCase();
  const hint = (typeHint || '').toLowerCase();

  // Detect Transfers first
  if (
    desc.includes('transfer') || desc.includes('trf to') || desc.includes('trf from') ||
    desc.includes('self transfer') || desc.includes('sweep') || desc.includes('fund trf') ||
    desc.includes('own ac') || desc.includes('internal trf') || hint.includes('transfer')
  ) {
    return { category: 'Transfers', type: 'transfer' };
  }

  // Detect Income
  if (isCredit || amount > 0 || hint.includes('credit') || hint.includes('income')) {
    if (desc.includes('salary') || desc.includes('payroll') || desc.includes('wages') || desc.includes('stipend')) {
      return { category: 'Salary', type: 'income' };
    }
    if (desc.includes('freelance') || desc.includes('consulting') || desc.includes('upwork') || desc.includes('fiverr') || desc.includes('client')) {
      return { category: 'Freelance Income', type: 'income' };
    }
    if (desc.includes('dividend') || desc.includes('interest') || desc.includes('mf redemption') || desc.includes('zerodha') || desc.includes('groww')) {
      return { category: 'Investments', type: 'income' };
    }
    return { category: 'Other', type: 'income' };
  }

  // Detect Expenses by Merchant & Keywords
  const combined = desc;
  if (combined.includes('swiggy') || combined.includes('zomato') || combined.includes('starbucks') ||
      combined.includes('mcdonald') || combined.includes('restaurant') || combined.includes('cafe') ||
      combined.includes('pizza') || combined.includes('burger') || combined.includes('dining')) {
    return { category: 'Food & Dining', type: 'expense' };
  }

  if (combined.includes('blinkit') || combined.includes('zepto') || combined.includes('instamart') ||
      combined.includes('supermarket') || combined.includes('grocery') || combined.includes('dmart') ||
      combined.includes('bigbasket') || combined.includes('milk') || combined.includes('fruits')) {
    return { category: 'Groceries', type: 'expense' };
  }

  if (combined.includes('uber') || combined.includes('ola') || combined.includes('rapido') ||
      combined.includes('metro') || combined.includes('petrol') || combined.includes('fuel') ||
      combined.includes('shell') || combined.includes('toll') || combined.includes('fastag')) {
    return { category: 'Transportation', type: 'expense' };
  }

  if (combined.includes('makemytrip') || combined.includes('irctc') || combined.includes('flight') ||
      combined.includes('indigo') || combined.includes('hotel') || combined.includes('airbnb') ||
      combined.includes('booking.com') || combined.includes('rail')) {
    return { category: 'Travel', type: 'expense' };
  }

  if (combined.includes('amazon') || combined.includes('flipkart') || combined.includes('myntra') ||
      combined.includes('zara') || combined.includes('h&m') || combined.includes('shopping') ||
      combined.includes('retail') || combined.includes('clothing')) {
    return { category: 'Shopping', type: 'expense' };
  }

  if (combined.includes('netflix') || combined.includes('spotify') || combined.includes('prime video') ||
      combined.includes('cinema') || combined.includes('pvr') || combined.includes('inox') ||
      combined.includes('bookmyshow') || combined.includes('game') || combined.includes('steam')) {
    return { category: 'Entertainment', type: 'expense' };
  }

  if (combined.includes('electricity') || combined.includes('bescom') || combined.includes('water') ||
      combined.includes('gas') || combined.includes('airtel') || combined.includes('jio') ||
      combined.includes('broadband') || combined.includes('utility') || combined.includes('bill') ||
      combined.includes('recharge')) {
    return { category: 'Bills & Utilities', type: 'expense' };
  }

  if (combined.includes('rent') || combined.includes('maintenance') || combined.includes('housing') ||
      combined.includes('society') || combined.includes('landlord')) {
    return { category: 'Rent & Housing', type: 'expense' };
  }

  if (combined.includes('pharmacy') || combined.includes('hospital') || combined.includes('apollo') ||
      combined.includes('1mg') || combined.includes('doctor') || combined.includes('clinic') ||
      combined.includes('health') || combined.includes('diagnostic')) {
    return { category: 'Healthcare', type: 'expense' };
  }

  if (combined.includes('coursera') || combined.includes('udemy') || combined.includes('tuition') ||
      combined.includes('college') || combined.includes('school') || combined.includes('course') ||
      combined.includes('books')) {
    return { category: 'Education', type: 'expense' };
  }

  if (combined.includes('zerodha') || combined.includes('groww') || combined.includes('sip') ||
      combined.includes('mutual fund') || combined.includes('stocks') || combined.includes('crypto')) {
    return { category: 'Investments', type: 'expense' };
  }

  return { category: 'Uncategorized', type: 'expense' };
}

// 6. Fast Cross-Platform Fingerprint Generator
export function generateTransactionFingerprint(
  userId: string,
  date: string,
  amount: number,
  description: string,
  ref?: string
): string {
  const normDate = date.trim().toLowerCase();
  const normAmt = Math.abs(amount).toFixed(2);
  const normDesc = description.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const normRef = (ref || '').trim().toLowerCase();
  const str = `${userId}:${normDate}:${normAmt}:${normDesc.slice(0, 30)}:${normRef}`;

  // Simple, deterministic 64-bit FNV-1a hash formatted as hex (zero external dependencies)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fp_${hex1}${hex2}`;
}

// 7. Process CSV into Normalized Transactions
export function processCSVData(
  csvContent: string,
  userId: string,
  customMapping?: Record<string, string>,
  existingFingerprints: Set<string> = new Set()
): ParseResult {
  const warnings: string[] = [];
  const { headers, rows } = parseCSV(csvContent);

  if (headers.length === 0 || rows.length === 0) {
    return {
      transactions: [],
      availableColumns: headers,
      totalRows: 0,
      validRows: 0,
      errorRows: 0,
      warnings: ['Uploaded CSV is empty or has no recognizable data rows.'],
      fileType: 'csv',
      requiresColumnMapping: true,
    };
  }

  const mapping = customMapping || detectColumnMapping(headers);

  // Check if mapping has minimum essential fields: date and (amount OR debit OR credit)
  const hasDate = Boolean(mapping.date);
  const hasAmount = Boolean(mapping.amount || mapping.debit || mapping.credit);

  if (!hasDate || !hasAmount) {
    return {
      transactions: [],
      detectedColumns: mapping,
      availableColumns: headers,
      totalRows: rows.length,
      validRows: 0,
      errorRows: rows.length,
      warnings: [
        'Could not automatically detect Date and Amount columns. Please verify column mappings below.',
      ],
      fileType: 'csv',
      requiresColumnMapping: true,
    };
  }

  const normalized: NormalizedImportTransaction[] = [];
  let validCount = 0;
  let errorCount = 0;

  rows.forEach((row, index) => {
    const rawDate = mapping.date ? row[mapping.date] : '';
    const rawDesc = mapping.description ? row[mapping.description] : '';
    const rawDebit = mapping.debit ? row[mapping.debit] : '';
    const rawCredit = mapping.credit ? row[mapping.credit] : '';
    const rawAmount = mapping.amount ? row[mapping.amount] : '';
    const rawType = mapping.type ? row[mapping.type] : '';
    const rawRef = mapping.reference ? row[mapping.reference] : '';
    const rawBal = mapping.balance ? row[mapping.balance] : '';

    const { formatted: dateStr, isValid: isDateValid } = parseFinancialDate(rawDate);
    const debitNum = parseFinancialAmount(rawDebit);
    const creditNum = parseFinancialAmount(rawCredit);
    const singleAmount = parseFinancialAmount(rawAmount);
    const balanceNum = parseFinancialAmount(rawBal);

    let finalAmount = 0;
    let isCredit = false;
    let hasValidAmount = false;

    // Prioritize separate debit & credit columns if present
    if (mapping.debit && mapping.credit) {
      if (debitNum !== null && debitNum !== 0) {
        finalAmount = -Math.abs(debitNum);
        isCredit = false;
        hasValidAmount = true;
      } else if (creditNum !== null && creditNum !== 0) {
        finalAmount = Math.abs(creditNum);
        isCredit = true;
        hasValidAmount = true;
      } else if (debitNum === 0 && creditNum === 0) {
        finalAmount = 0;
        hasValidAmount = true;
      }
    } else if (mapping.amount && singleAmount !== null) {
      const typeStr = (rawType || '').toLowerCase();
      if (typeStr.includes('cr') || typeStr.includes('credit') || typeStr.includes('deposit')) {
        finalAmount = Math.abs(singleAmount);
        isCredit = true;
      } else if (typeStr.includes('dr') || typeStr.includes('debit') || typeStr.includes('withdrawal')) {
        finalAmount = -Math.abs(singleAmount);
        isCredit = false;
      } else {
        finalAmount = singleAmount;
        isCredit = singleAmount > 0;
      }
      hasValidAmount = true;
    } else if (mapping.debit && debitNum !== null) {
      finalAmount = -Math.abs(debitNum);
      isCredit = false;
      hasValidAmount = true;
    } else if (mapping.credit && creditNum !== null) {
      finalAmount = Math.abs(creditNum);
      isCredit = true;
      hasValidAmount = true;
    }

    const { category, type } = autoCategorize(rawDesc, finalAmount, isCredit, rawType);
    const merchant = cleanMerchantName(rawDesc);
    const fingerprint = generateTransactionFingerprint(
      userId,
      dateStr || rawDate,
      finalAmount,
      rawDesc,
      rawRef
    );

    const isDuplicate = existingFingerprints.has(fingerprint);
    let validationError: string | undefined;

    if (!isDateValid) {
      validationError = `Unrecognized date format: "${rawDate}"`;
    } else if (!hasValidAmount) {
      validationError = 'Missing or unparseable amount figure';
    }

    const isValid = !validationError;
    if (isValid) validCount++;
    else errorCount++;

    normalized.push({
      id: `imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      date: dateStr || rawDate || 'Unknown Date',
      rawDate,
      description: rawDesc || 'Bank Transaction',
      merchant,
      amount: finalAmount,
      type,
      category,
      referenceNumber: rawRef || undefined,
      balance: balanceNum !== null ? balanceNum : undefined,
      selected: isValid && !isDuplicate,
      isValid,
      validationError,
      isDuplicate,
      fingerprint,
      originalRow: row,
    });
  });

  return {
    transactions: normalized,
    detectedColumns: mapping,
    availableColumns: headers,
    totalRows: rows.length,
    validRows: validCount,
    errorRows: errorCount,
    warnings,
    fileType: 'csv',
    requiresColumnMapping: false,
  };
}
