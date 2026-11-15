import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { PDFParse } from 'pdf-parse';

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

export const STANDARD_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transportation',
  'Shopping',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills & Utilities',
  'Rent & Housing',
  'Travel',
  'Salary',
  'Freelance Income',
  'Investments',
  'Transfers',
  'Other',
  'Uncategorized',
] as const;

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
    // Skip empty lines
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
    if (!mapping.date && (c.includes('date') || c.includes('txn') && c.includes('date') || c === 'dt' || c === 'valuedate')) {
      mapping.date = h;
    }
    // Description / Narration
    else if (!mapping.description && (
      c.includes('narration') || c.includes('description') || c.includes('particular') ||
      c.includes('details') || c.includes('remark') || c.includes('merchant') || c.includes('payee')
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

const MONTH_MAP: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  january: '01', february: '02', march: '03', april: '04', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

export function normalizeDate(raw: string): { iso: string; formatted: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const str = raw.trim();
  if (!str) return null;

  // 1. Try ISO: YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const dt = new Date(iso);
    if (!isNaN(dt.getTime())) {
      return { iso, formatted: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
    }
  }

  // 2. Try DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    let y = dmyMatch[3];
    if (y.length === 2) y = (parseInt(y, 10) > 50 ? '19' : '20') + y;
    const iso = `${y}-${m}-${d}`;
    const dt = new Date(iso);
    if (!isNaN(dt.getTime())) {
      return { iso, formatted: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
    }
  }

  // 3. Try DD-Mon-YYYY (e.g., 28-May-2025 or 28 May 2025)
  const textMonthMatch = str.match(/^(\d{1,2})[\s\-/]+([a-zA-Z]{3,9})[\s\-/]+(\d{2,4})/);
  if (textMonthMatch) {
    const d = textMonthMatch[1].padStart(2, '0');
    const monthStr = textMonthMatch[2].toLowerCase();
    const m = MONTH_MAP[monthStr];
    let y = textMonthMatch[3];
    if (y.length === 2) y = (parseInt(y, 10) > 50 ? '19' : '20') + y;
    if (m) {
      const iso = `${y}-${m}-${d}`;
      const dt = new Date(iso);
      if (!isNaN(dt.getTime())) {
        return { iso, formatted: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
      }
    }
  }

  // Fallback to standard JS Date parsing
  const fallbackDate = new Date(str);
  if (!isNaN(fallbackDate.getTime())) {
    const iso = fallbackDate.toISOString().split('T')[0];
    return { iso, formatted: fallbackDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
  }

  return null;
}

// 4. Clean Merchant Extraction from Statement Narration
export function extractMerchantAndCleanNarration(narration: string): { merchant: string; cleanDescription: string } {
  if (!narration) return { merchant: 'Unknown Merchant', cleanDescription: '' };

  let text = narration.trim();

  // Common banking narration prefixes to strip
  text = text.replace(/^(UPI\/|POS\/|IMPS\/|NEFT\/|RTGS\/|ACH\/|ATM\/|INB\/|ECOM\/|BILLDESK\/|RAZORPAY\/|PAYTM\/)/i, '');
  text = text.replace(/^(TRANSFER TO|TRANSFER FROM|DEBIT CARD PURCHASE|CASH WITHDRAWAL|AUTO DEBIT FOR)\s+/i, '');

  // Extract merchant name candidate
  const parts = text.split(/[\/@:_\-]/).map(p => p.trim()).filter(Boolean);
  let merchant = parts[0] || text;

  // Clean specific known services
  const lower = text.toLowerCase();
  if (lower.includes('swiggy')) merchant = 'Swiggy';
  else if (lower.includes('zomato')) merchant = 'Zomato';
  else if (lower.includes('amazon')) merchant = 'Amazon';
  else if (lower.includes('flipkart')) merchant = 'Flipkart';
  else if (lower.includes('blinkit')) merchant = 'Blinkit';
  else if (lower.includes('zepto')) merchant = 'Zepto';
  else if (lower.includes('instamart')) merchant = 'Swiggy Instamart';
  else if (lower.includes('uber')) merchant = 'Uber';
  else if (lower.includes('ola')) merchant = 'Ola Cabs';
  else if (lower.includes('netflix')) merchant = 'Netflix';
  else if (lower.includes('spotify')) merchant = 'Spotify';
  else if (lower.includes('figma')) merchant = 'Figma';
  else if (lower.includes('google')) merchant = 'Google Services';
  else if (lower.includes('apple')) merchant = 'Apple';
  else if (lower.includes('airtel')) merchant = 'Airtel';
  else if (lower.includes('jio')) merchant = 'Jio Telecom';
  else if (lower.includes('salary') || lower.includes('payroll')) merchant = 'Salary Deposit';
  else if (lower.includes('interest')) merchant = 'Bank Interest';
  else if (lower.includes('dividend')) merchant = 'Investment Dividend';
  else if (lower.includes('zerodha')) merchant = 'Zerodha';
  else if (lower.includes('groww')) merchant = 'Groww';

  // Capitalize nicely
  merchant = merchant.slice(0, 32).trim();
  if (merchant.length > 0) {
    merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1);
  }

  return { merchant: merchant || 'Transaction', cleanDescription: narration.trim() };
}

// 5. Intelligent Categorization Engine
export function autoCategorize(description: string, merchant: string, amount: number, rawType?: string): {
  category: string;
  type: 'income' | 'expense' | 'transfer';
} {
  const combined = `${description} ${merchant} ${rawType || ''}`.toLowerCase();

  // A. Transfer Detection
  if (
    combined.includes('self transfer') ||
    combined.includes('to self') ||
    combined.includes('own ac') ||
    combined.includes('wallet top-up') ||
    combined.includes('transfer to secondary') ||
    combined.includes('internal transfer') ||
    combined.includes('sweep in') ||
    combined.includes('sweep out')
  ) {
    return { category: 'Transfers', type: 'transfer' };
  }

  // B. Income Check (if positive amount or explicitly credit)
  if (amount > 0 || rawType?.toLowerCase().includes('cr') || rawType?.toLowerCase().includes('credit')) {
    if (combined.includes('salary') || combined.includes('payroll') || combined.includes('wages') || combined.includes('stipend')) {
      return { category: 'Salary', type: 'income' };
    }
    if (combined.includes('freelance') || combined.includes('consulting') || combined.includes('contract') || combined.includes('upwork')) {
      return { category: 'Freelance Income', type: 'income' };
    }
    if (combined.includes('dividend') || combined.includes('interest') || combined.includes('mutual fund') || combined.includes('capital gain')) {
      return { category: 'Investments', type: 'income' };
    }
    if (combined.includes('refund') || combined.includes('cashback') || combined.includes('reversal')) {
      return { category: 'Other', type: 'income' };
    }
    // Generic Income
    return { category: 'Other', type: 'income' };
  }

  // C. Expense Categorization Rules
  if (combined.includes('swiggy') || combined.includes('zomato') || combined.includes('restaurant') ||
      combined.includes('mcdonald') || combined.includes('starbucks') || combined.includes('cafe') ||
      combined.includes('domino') || combined.includes('dining') || combined.includes('food')) {
    return { category: 'Food & Dining', type: 'expense' };
  }

  if (combined.includes('blinkit') || combined.includes('zepto') || combined.includes('instamart') ||
      combined.includes('bigbasket') || combined.includes('supermarket') || combined.includes('grocery') ||
      combined.includes('dmart') || combined.includes('nature basket')) {
    return { category: 'Groceries', type: 'expense' };
  }

  if (combined.includes('uber') || combined.includes('ola') || combined.includes('metro') ||
      combined.includes('petrol') || combined.includes('fuel') || combined.includes('rapido') ||
      combined.includes('bus') || combined.includes('toll')) {
    return { category: 'Transportation', type: 'expense' };
  }

  if (combined.includes('flight') || combined.includes('makemytrip') || combined.includes('hotel') ||
      combined.includes('airbnb') || combined.includes('irctc') || combined.includes('indigo') ||
      combined.includes('travel') || combined.includes('booking.com')) {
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

// 6. Stable Transaction Fingerprint Generator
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
  return crypto.createHash('sha256').update(str).digest('hex');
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
        'Automatic column detection could not confidently locate Date and Amount/Debit/Credit columns. Please map columns manually.',
      ],
      fileType: 'csv',
      requiresColumnMapping: true,
    };
  }

  const transactions: NormalizedImportTransaction[] = [];
  let validCount = 0;
  let errorCount = 0;

  rows.forEach((row, idx) => {
    const rawDate = row[mapping.date] || '';
    const dateParsed = normalizeDate(rawDate);
    const rawDesc = row[mapping.description] || row[mapping.reference] || `Row ${idx + 1}`;
    const rawRef = row[mapping.reference] || '';
    const rawBalance = parseFinancialAmount(row[mapping.balance]);

    let finalAmount = 0;
    let explicitType: 'income' | 'expense' | 'transfer' | undefined;

    if (mapping.debit && mapping.credit) {
      const debitVal = parseFinancialAmount(row[mapping.debit]);
      const creditVal = parseFinancialAmount(row[mapping.credit]);

      if (debitVal && debitVal > 0) {
        finalAmount = -Math.abs(debitVal);
        explicitType = 'expense';
      } else if (creditVal && creditVal > 0) {
        finalAmount = Math.abs(creditVal);
        explicitType = 'income';
      } else if (debitVal && debitVal < 0) {
        finalAmount = debitVal;
        explicitType = 'expense';
      }
    } else if (mapping.amount) {
      const amtVal = parseFinancialAmount(row[mapping.amount]);
      if (amtVal !== null) {
        const typeCol = mapping.type ? (row[mapping.type] || '').toLowerCase() : '';
        if (typeCol.includes('dr') || typeCol.includes('debit') || typeCol.includes('withdrawal')) {
          finalAmount = -Math.abs(amtVal);
          explicitType = 'expense';
        } else if (typeCol.includes('cr') || typeCol.includes('credit') || typeCol.includes('deposit')) {
          finalAmount = Math.abs(amtVal);
          explicitType = 'income';
        } else {
          finalAmount = amtVal;
        }
      }
    }

    const { merchant, cleanDescription } = extractMerchantAndCleanNarration(rawDesc);
    const { category, type: detectedType } = autoCategorize(
      cleanDescription,
      merchant,
      finalAmount,
      row[mapping.type]
    );

    const txType = explicitType || detectedType;
    // Ensure negative sign for expense, positive for income
    if (txType === 'expense' && finalAmount > 0) finalAmount = -finalAmount;
    if (txType === 'income' && finalAmount < 0) finalAmount = Math.abs(finalAmount);

    let isValid = true;
    let validationError: string | undefined;

    if (!dateParsed) {
      isValid = false;
      validationError = `Invalid or unparseable date: "${rawDate}"`;
    } else if (finalAmount === 0) {
      isValid = false;
      validationError = 'Amount is zero or could not be determined';
    }

    const formattedDate = dateParsed ? dateParsed.formatted : rawDate;
    const fingerprint = generateTransactionFingerprint(
      userId,
      dateParsed?.iso || rawDate,
      finalAmount,
      cleanDescription,
      rawRef
    );

    const isDuplicate = existingFingerprints.has(fingerprint);

    if (isValid) {
      validCount++;
    } else {
      errorCount++;
    }

    transactions.push({
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date: formattedDate,
      rawDate,
      description: cleanDescription,
      merchant,
      amount: finalAmount,
      type: txType,
      category,
      referenceNumber: rawRef || undefined,
      balance: rawBalance !== null ? rawBalance : undefined,
      selected: isValid && !isDuplicate,
      isValid,
      validationError,
      isDuplicate,
      fingerprint,
      originalRow: row,
    });
  });

  return {
    transactions,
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

// 8. Deterministic PDF Bank Statement Extraction Engine
export async function processPDFData(
  buffer: Buffer,
  userId: string,
  existingFingerprints: Set<string> = new Set()
): Promise<ParseResult> {
  const warnings: string[] = [];

  let pdfText = '';
  let parser: PDFParse | null = null;
  try {
    parser = new PDFParse({ data: buffer });
    const textResult = await parser.getText();
    pdfText = textResult?.text || '';
  } catch (err: any) {
    return {
      transactions: [],
      totalRows: 0,
      validRows: 0,
      errorRows: 0,
      warnings: [`Failed to parse PDF document: ${err.message || 'Corrupt or password-protected PDF'}`],
      fileType: 'pdf',
    };
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // parser destroy ignore
      }
    }
  }

  const trimmedText = pdfText.trim();
  const isScanned = trimmedText.length < 50;

  // If scanned or low-text PDF, attempt Gemini Vision / Multimodal OCR if available
  if (isScanned && process.env.GEMINI_API_KEY) {
    try {
      const aiResult = await extractTransactionsViaGemini(buffer, userId, existingFingerprints);
      if (aiResult.transactions.length > 0) {
        return aiResult;
      }
    } catch (e: any) {
      warnings.push(`Gemini OCR notice: ${e.message}`);
    }
  }

  if (trimmedText.length === 0) {
    return {
      transactions: [],
      totalRows: 0,
      validRows: 0,
      errorRows: 0,
      warnings: ['The uploaded PDF contains no selectable text or tabular data. It may be an image-only scan.'],
      fileType: 'pdf',
      isScanned: true,
    };
  }

  // Deterministic Line-by-Line Regex Parsing for standard bank statements
  const lines = trimmedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const candidateRows: ParsedRawRow[] = [];

  // Regex patterns for line start matching dates
  const dateLeadingRegex = /^(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}\s+[a-zA-Z]{3,9}\s+\d{2,4})\b/;

  let currentRow: { dateStr: string; textLines: string[]; numbers: number[] } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(dateLeadingRegex);

    if (match) {
      if (currentRow) {
        processCandidateRow(currentRow, candidateRows);
      }
      const dateStr = match[1];
      const remainder = line.substring(match[0].length).trim();
      currentRow = {
        dateStr,
        textLines: [remainder],
        numbers: [],
      };
    } else if (currentRow) {
      // Continuation line of multi-line statement narration or row figures
      currentRow.textLines.push(line);
    }
  }

  if (currentRow) {
    processCandidateRow(currentRow, candidateRows);
  }

  if (candidateRows.length === 0) {
    // Try table row heuristic: lines that contain amounts and dates anywhere
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const dMatch = line.match(/(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}\s+[a-zA-Z]{3,9}\s+\d{2,4})/);
      const moneyMatches = line.match(/(?:₹|\$|€|rs\.?)?\s*[\d,]+\.\d{2}/gi);
      if (dMatch && moneyMatches && moneyMatches.length >= 1) {
        const dStr = dMatch[1];
        const desc = line.replace(dStr, '').replace(/(?:₹|\$|€|rs\.?)?\s*[\d,]+\.\d{2}/gi, '').trim();
        const amt = parseFinancialAmount(moneyMatches[0]);
        if (amt) {
          candidateRows.push({
            date: dStr,
            description: desc,
            amount: amt,
            raw: { line },
            rowIndex: candidateRows.length,
          });
        }
      }
    }
  }

  const transactions: NormalizedImportTransaction[] = [];
  let validCount = 0;
  let errorCount = 0;

  candidateRows.forEach((row, idx) => {
    const rawDate = row.date || '';
    const dateParsed = normalizeDate(rawDate);
    const rawDesc = row.description || `Statement Entry ${idx + 1}`;
    let finalAmount = row.amount || (row.credit ? row.credit : row.debit ? -Math.abs(row.debit) : 0);

    const { merchant, cleanDescription } = extractMerchantAndCleanNarration(rawDesc);
    const { category, type: detectedType } = autoCategorize(
      cleanDescription,
      merchant,
      finalAmount,
      row.type
    );

    let txType = detectedType;
    if (finalAmount < 0) txType = 'expense';
    else if (finalAmount > 0 && txType !== 'transfer') txType = 'income';

    let isValid = true;
    let validationError: string | undefined;

    if (!dateParsed) {
      isValid = false;
      validationError = `Invalid date format: "${rawDate}"`;
    } else if (finalAmount === 0) {
      isValid = false;
      validationError = 'Amount missing or zero';
    }

    const formattedDate = dateParsed ? dateParsed.formatted : rawDate;
    const fingerprint = generateTransactionFingerprint(
      userId,
      dateParsed?.iso || rawDate,
      finalAmount,
      cleanDescription,
      row.reference
    );

    const isDuplicate = existingFingerprints.has(fingerprint);

    if (isValid) validCount++;
    else errorCount++;

    transactions.push({
      id: `pdf-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date: formattedDate,
      rawDate,
      description: cleanDescription,
      merchant,
      amount: finalAmount,
      type: txType,
      category,
      referenceNumber: row.reference,
      balance: row.balance !== null ? row.balance : undefined,
      selected: isValid && !isDuplicate,
      isValid,
      validationError,
      isDuplicate,
      fingerprint,
      originalRow: row.raw,
    });
  });

  if (transactions.length === 0) {
    warnings.push('No structured transaction rows could be matched in the PDF. Consider exporting CSV from your online banking portal.');
  }

  return {
    transactions,
    totalRows: transactions.length,
    validRows: validCount,
    errorRows: errorCount,
    warnings,
    fileType: 'pdf',
    isScanned,
  };
}

function processCandidateRow(
  item: { dateStr: string; textLines: string[] },
  out: ParsedRawRow[]
) {
  const fullText = item.textLines.join(' ');

  // Extract financial numbers with decimals from line
  const amountRegex = /(?:₹|\$|€|rs\.?)?\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{2}))\b/gi;
  const numbers: number[] = [];
  let m: RegExpExecArray | null;

  while ((m = amountRegex.exec(fullText)) !== null) {
    const val = parseFinancialAmount(m[1]);
    if (val !== null && val > 0) {
      numbers.push(val);
    }
  }

  // Remove the extracted numbers from description
  let cleanedDesc = fullText.replace(amountRegex, '').replace(/\s{2,}/g, ' ').trim();

  // Reference extraction (e.g. UTR / Chq / Ref / UPI-123456789)
  const refMatch = fullText.match(/\b(?:chq|ref|utr|txn|upi|neft|imps)[.:#\s]*([a-zA-Z0-9]{6,22})/i);
  const reference = refMatch ? refMatch[1] : undefined;

  let debit: number | null = null;
  let credit: number | null = null;
  let balance: number | null = null;
  let amount: number | null = null;

  const isCR = /\b(cr|credit|deposit)\b/i.test(fullText);
  const isDR = /\b(dr|debit|withdrawal)\b/i.test(fullText);

  if (numbers.length >= 2) {
    // If 2 numbers: typically [TxnAmount, Balance]
    const txnAmt = numbers[0];
    balance = numbers[numbers.length - 1];
    if (isCR) credit = txnAmt;
    else debit = txnAmt;
    amount = isCR ? txnAmt : -txnAmt;
  } else if (numbers.length === 1) {
    const single = numbers[0];
    if (isCR) {
      credit = single;
      amount = single;
    } else {
      debit = single;
      amount = -single;
    }
  }

  if (amount !== null) {
    out.push({
      date: item.dateStr,
      description: cleanedDesc,
      debit,
      credit,
      amount,
      reference,
      balance,
      raw: { text: fullText },
      rowIndex: out.length,
    });
  }
}

// 9. Gemini OCR Assistant for Scanned / Complex Bank Statements
async function extractTransactionsViaGemini(
  buffer: Buffer,
  userId: string,
  existingFingerprints: Set<string>
): Promise<ParseResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      transactions: [],
      totalRows: 0,
      validRows: 0,
      errorRows: 0,
      warnings: ['Gemini API key not configured for OCR fallback.'],
      fileType: 'pdf',
      isScanned: true,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const base64Data = buffer.toString('base64');

  const prompt = `You are a financial statement parsing engine. Extract all bank transactions from this document.
Return ONLY valid JSON array with objects matching this exact schema:
[
  {
    "date": "YYYY-MM-DD",
    "description": "Full narration/merchant",
    "amount": number (POSITIVE for credit/deposit/income, NEGATIVE for debit/withdrawal/expense),
    "category": "one of: Food & Dining, Groceries, Transportation, Shopping, Education, Entertainment, Healthcare, Bills & Utilities, Rent & Housing, Travel, Salary, Freelance Income, Investments, Transfers, Other",
    "type": "income" | "expense" | "transfer",
    "reference": "optional reference number",
    "balance": optional numeric closing balance
  }
]
Do not wrap in markdown or add explanations.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Data,
            },
          },
        ],
      },
    ],
  });

  const responseText = response.text || '';
  const jsonMatch = responseText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    return {
      transactions: [],
      totalRows: 0,
      validRows: 0,
      errorRows: 0,
      warnings: ['Could not extract structured data from scanned document.'],
      fileType: 'pdf',
      isScanned: true,
    };
  }

  const items: any[] = JSON.parse(jsonMatch[0]);
  const transactions: NormalizedImportTransaction[] = [];
  let validCount = 0;

  items.forEach((item, idx) => {
    const rawDate = item.date || '';
    const dateParsed = normalizeDate(rawDate);
    const finalAmount = Number(item.amount) || 0;
    const { merchant, cleanDescription } = extractMerchantAndCleanNarration(item.description || '');

    const txType: 'income' | 'expense' | 'transfer' =
      item.type === 'transfer' ? 'transfer' : finalAmount > 0 ? 'income' : 'expense';

    const isValid = Boolean(dateParsed && finalAmount !== 0);
    if (isValid) validCount++;

    const formattedDate = dateParsed ? dateParsed.formatted : rawDate;
    const fingerprint = generateTransactionFingerprint(
      userId,
      dateParsed?.iso || rawDate,
      finalAmount,
      cleanDescription,
      item.reference
    );

    const isDuplicate = existingFingerprints.has(fingerprint);

    transactions.push({
      id: `ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date: formattedDate,
      rawDate,
      description: cleanDescription,
      merchant,
      amount: finalAmount,
      type: txType,
      category: item.category || 'Other',
      referenceNumber: item.reference,
      balance: item.balance ? Number(item.balance) : undefined,
      selected: isValid && !isDuplicate,
      isValid,
      validationError: isValid ? undefined : 'Invalid record from document',
      isDuplicate,
      fingerprint,
      originalRow: item,
    });
  });

  return {
    transactions,
    totalRows: transactions.length,
    validRows: validCount,
    errorRows: transactions.length - validCount,
    warnings: [],
    fileType: 'pdf',
    isScanned: true,
  };
}
