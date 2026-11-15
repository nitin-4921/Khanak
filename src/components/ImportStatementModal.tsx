import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  X,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  Info,
  Check,
  Eye,
  Trash2,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { CurrencyType, ExtractedTransaction, ImportSummary, STANDARD_CATEGORIES } from '../types';
import { api } from '../api/client';
import { processCSVData } from '../utils/csvParser';


interface ImportStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency: CurrencyType;
  onImportComplete: (importedCount: number, summary: ImportSummary) => void;
}

export const ImportStatementModal: React.FC<ImportStatementModalProps> = ({
  isOpen,
  onClose,
  currency,
  onImportComplete,
}) => {
  const [step, setStep] = useState<'upload' | 'processing' | 'mapping' | 'preview' | 'summary'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>('Validating file...');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extracted rows state
  const [transactions, setTransactions] = useState<ExtractedTransaction[]>([]);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'pdf'>('csv');
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<Record<string, string>>({});
  const [rawCsvPreview, setRawCsvPreview] = useState<string>('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [filterMode, setFilterMode] = useState<'all' | 'valid' | 'duplicates' | 'errors'>('all');

  // Summary state after confirmation
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';

  // Handle Drag & Drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    setErrorMessage(null);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext !== 'csv' && ext !== 'pdf') {
      setErrorMessage('Unsupported file format. Please upload a .csv or .pdf file.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 10 MB limit. Please upload a smaller bank statement.');
      return;
    }

    setSelectedFile(file);
    startFileProcessing(file);
  };

  const startFileProcessing = async (file: File, customMapping?: Record<string, string>) => {
    setStep('processing');
    setUploadProgress(15);
    setProcessingStatus('Uploading statement to secure memory sandbox...');

    try {
      setTimeout(() => setUploadProgress(45), 250);
      setProcessingStatus(
        file.name.endsWith('.pdf')
          ? 'Scanning PDF text layer and extracting tabular lines...'
          : 'Parsing CSV records and detecting financial headers...'
      );

      let response: {
        success: boolean;
        fileName: string;
        fileType: 'csv' | 'pdf';
        fileSizeBytes?: number;
        rawCsvPreview?: string;
        result: any;
      };

      try {
        response = await api.parseStatement(file, customMapping);
      } catch (err: any) {
        // If file is CSV and network request failed, use resilient client-side CSV parsing fallback
        if (file.name.toLowerCase().endsWith('.csv')) {
          console.warn('Network parse request issue, using client-side CSV parsing engine:', err);
          const csvText = await file.text();
          const localResult = processCSVData(csvText, 'user', customMapping);
          response = {
            success: true,
            fileName: file.name,
            fileType: 'csv',
            fileSizeBytes: file.size,
            rawCsvPreview: csvText.slice(0, 5000),
            result: localResult,
          };
        } else {
          throw err;
        }
      }

      setUploadProgress(85);
      setProcessingStatus('Categorizing transactions and checking duplicates...');

      const result = response.result;
      setFileName(response.fileName);
      setFileType(response.fileType);
      setWarnings(result.warnings || []);
      setAvailableColumns(result.availableColumns || []);
      setDetectedColumns(result.detectedColumns || {});
      if (response.rawCsvPreview) {
        setRawCsvPreview(response.rawCsvPreview);
      }

      if (result.requiresColumnMapping && result.availableColumns && result.availableColumns.length > 0) {
        setStep('mapping');
        return;
      }

      setTransactions(result.transactions || []);
      setUploadProgress(100);
      setStep('preview');
    } catch (err: any) {
      console.error('Processing error:', err);
      setErrorMessage(err.message || 'Failed to parse the bank statement.');
      setStep('upload');
    }
  };

  // Re-map CSV columns
  const handleApplyCustomMapping = async () => {
    if (!selectedFile) return;
    setStep('processing');
    setProcessingStatus('Re-analyzing CSV with customized column schema...');
    try {
      if (rawCsvPreview) {
        const localResult = processCSVData(rawCsvPreview, 'user', detectedColumns);
        setTransactions(localResult.transactions || []);
        setWarnings(localResult.warnings || []);
        setStep('preview');
      } else {
        await startFileProcessing(selectedFile, detectedColumns);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to re-map CSV columns.');
      setStep('mapping');
    }
  };

  // Transaction Editing Handlers
  const handleToggleSelect = (id: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t))
    );
  };

  const handleSelectAll = (select: boolean) => {
    setTransactions((prev) =>
      prev.map((t) => ({ ...t, selected: select && t.isValid }))
    );
  };

  const handleSkipDuplicates = () => {
    setTransactions((prev) =>
      prev.map((t) => (t.isDuplicate ? { ...t, selected: false } : t))
    );
  };

  const handleUpdateTransaction = (id: string, updates: Partial<ExtractedTransaction>) => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated = { ...t, ...updates };

        // Re-validate row if amount or date changes
        if (updates.amount !== undefined) {
          const num = Number(updates.amount);
          if (isNaN(num) || num === 0) {
            updated.isValid = false;
            updated.validationError = 'Amount cannot be zero or invalid';
          } else {
            updated.isValid = true;
            updated.validationError = undefined;
          }
        }
        return updated;
      })
    );
  };

  const handleToggleType = (id: string) => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextType =
          t.type === 'expense' ? 'income' : t.type === 'income' ? 'transfer' : 'expense';
        let amt = Math.abs(t.amount);
        if (nextType === 'expense') amt = -amt;
        return {
          ...t,
          type: nextType,
          amount: amt,
        };
      })
    );
  };

  const handleDeleteRow = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  // Confirm Import
  const handleConfirmImport = async () => {
    const selectedTransactions = transactions.filter((t) => t.selected && t.isValid);
    if (selectedTransactions.length === 0) {
      setErrorMessage('Please select at least one valid transaction to import.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const duplicateCount = transactions.filter((t) => t.isDuplicate && !t.selected).length;
    const needsCorrectionCount = transactions.filter((t) => !t.isValid).length;

    try {
      const res = await api.confirmImport({
        transactions: selectedTransactions,
        fileName,
        fileType,
        totalDetected: transactions.length,
        totalSelected: selectedTransactions.length,
        duplicateCount,
        needsCorrectionCount,
      });

      setImportSummary(res.summary);
      setStep('summary');
      onImportComplete(res.importedCount, res.summary);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to complete transaction import.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered transactions for preview list
  const filteredTransactions = transactions.filter((t) => {
    if (filterMode === 'valid') return t.isValid && !t.isDuplicate;
    if (filterMode === 'duplicates') return t.isDuplicate;
    if (filterMode === 'errors') return !t.isValid;
    return true;
  });

  const totalDetected = transactions.length;
  const totalSelected = transactions.filter((t) => t.selected && t.isValid).length;
  const totalDuplicates = transactions.filter((t) => t.isDuplicate).length;
  const totalErrors = transactions.filter((t) => !t.isValid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>Import Bank Statements & Ledger</span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  CSV + PDF
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Deterministic extraction with column auto-mapping, duplicate protection & interactive review.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {errorMessage && (
            <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-700 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1">{errorMessage}</div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-400 hover:text-rose-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* STEP 1: Upload Dropzone */}
          {step === 'upload' && (
            <div className="flex flex-col gap-6">
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50/50 scale-[0.99]'
                    : 'border-slate-200 hover:border-emerald-400 hover:bg-slate-50/70 bg-slate-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv, .pdf, text/csv, application/pdf"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                <div className="w-16 h-16 rounded-3xl bg-white shadow-xs border border-slate-100 flex items-center justify-center text-emerald-600">
                  <UploadCloud className="w-8 h-8" />
                </div>

                <div className="max-w-md">
                  <h3 className="text-base font-bold text-slate-800">
                    Click to browse or drag and drop your statement
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports <span className="font-semibold text-slate-700">.CSV</span> spreadsheets and{' '}
                    <span className="font-semibold text-slate-700">.PDF</span> bank statements up to 10 MB.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Select File from Computer
                </button>
              </div>

              {/* Supported formats guidance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">CSV Formats Supported</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      Single-column signed amount or dual Debit/Credit columns. Auto-detects Date, Narration, Ref, and Balance.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">PDF Bank Statements</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      Compatible with statements from HDFC, SBI, ICICI, Axis, Chase, BoA, Revolut, and general statement tables.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Processing Progress */}
          {step === 'processing' && (
            <div className="py-14 flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 animate-pulse">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Analyzing Your Statement</h3>
              <p className="text-xs text-slate-500 mt-1 mb-6">{processingStatus}</p>

              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 mt-2 block">
                {uploadProgress}% processed
              </span>
            </div>
          )}

          {/* STEP 3: Manual Column Mapping (for non-standard CSVs) */}
          {step === 'mapping' && (
            <div className="flex flex-col gap-5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-3">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Column Mapping Needed:</span> We noticed non-standard header names in{' '}
                  <span className="font-semibold">{selectedFile?.name}</span>. Please map the columns below so we can
                  accurately parse dates and amounts.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Date Column <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={detectedColumns.date || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Date Column --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Description / Narration Column
                  </label>
                  <select
                    value={detectedColumns.description || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, description: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Narration Column --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Debit / Withdrawal Column (If separate)
                  </label>
                  <select
                    value={detectedColumns.debit || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, debit: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Debit Column (or None) --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Credit / Deposit Column (If separate)
                  </label>
                  <select
                    value={detectedColumns.credit || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, credit: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Credit Column (or None) --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Single Amount Column (If Debit/Credit not separate)
                  </label>
                  <select
                    value={detectedColumns.amount || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, amount: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Amount Column (or None) --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Reference / Cheque # Column (Optional)
                  </label>
                  <select
                    value={detectedColumns.reference || ''}
                    onChange={(e) => setDetectedColumns({ ...detectedColumns, reference: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="">-- Select Reference Column (Optional) --</option>
                    {availableColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep('upload')}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyCustomMapping}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  Apply & Re-Parse
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Review and Edit Extracted Transactions */}
          {step === 'preview' && (
            <div className="flex flex-col gap-4">
              {/* Summary Stats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <span className="text-[11px] font-semibold text-slate-500 block">Total Detected</span>
                  <span className="text-base font-bold text-slate-800">{totalDetected}</span>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-3">
                  <span className="text-[11px] font-semibold text-emerald-700 block">Selected to Import</span>
                  <span className="text-base font-bold text-emerald-700">{totalSelected}</span>
                </div>
                <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-3">
                  <span className="text-[11px] font-semibold text-amber-700 block">Duplicates Detected</span>
                  <span className="text-base font-bold text-amber-700">{totalDuplicates}</span>
                </div>
                <div className="bg-rose-50/60 border border-rose-100 rounded-2xl p-3">
                  <span className="text-[11px] font-semibold text-rose-700 block">Invalid / Errors</span>
                  <span className="text-base font-bold text-rose-700">{totalErrors}</span>
                </div>
              </div>

              {/* Action and Filter Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleSelectAll(true)}
                    className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectAll(false)}
                    className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Deselect All
                  </button>
                  {totalDuplicates > 0 && (
                    <button
                      type="button"
                      onClick={handleSkipDuplicates}
                      className="px-2.5 py-1 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Skip All Duplicates
                    </button>
                  )}
                  {fileType === 'csv' && (
                    <button
                      type="button"
                      onClick={() => setStep('mapping')}
                      className="px-2.5 py-1 text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Adjust Columns</span>
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-xs font-medium text-slate-600 self-start sm:self-auto">
                  <button
                    onClick={() => setFilterMode('all')}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      filterMode === 'all' ? 'bg-white shadow-xs font-bold text-slate-800' : 'hover:text-slate-900'
                    }`}
                  >
                    All ({totalDetected})
                  </button>
                  <button
                    onClick={() => setFilterMode('valid')}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      filterMode === 'valid' ? 'bg-white shadow-xs font-bold text-emerald-700' : 'hover:text-slate-900'
                    }`}
                  >
                    Valid ({transactions.filter((t) => t.isValid && !t.isDuplicate).length})
                  </button>
                  {totalDuplicates > 0 && (
                    <button
                      onClick={() => setFilterMode('duplicates')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        filterMode === 'duplicates'
                          ? 'bg-white shadow-xs font-bold text-amber-700'
                          : 'hover:text-slate-900'
                      }`}
                    >
                      Duplicates ({totalDuplicates})
                    </button>
                  )}
                  {totalErrors > 0 && (
                    <button
                      onClick={() => setFilterMode('errors')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        filterMode === 'errors'
                          ? 'bg-white shadow-xs font-bold text-rose-700'
                          : 'hover:text-slate-900'
                      }`}
                    >
                      Errors ({totalErrors})
                    </button>
                  )}
                </div>
              </div>

              {/* Transactions Editable Review Grid */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="max-h-[46vh] overflow-y-auto divide-y divide-slate-100">
                  {filteredTransactions.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No transactions match this filter.
                    </div>
                  ) : (
                    filteredTransactions.map((tx) => {
                      const isIncome = tx.amount > 0;
                      return (
                        <div
                          key={tx.id}
                          className={`p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors ${
                            !tx.selected
                              ? 'bg-slate-50/50 opacity-60'
                              : tx.isDuplicate
                              ? 'bg-amber-50/20'
                              : !tx.isValid
                              ? 'bg-rose-50/30'
                              : 'bg-white hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {/* Checkbox */}
                            <input
                              type="checkbox"
                              checked={tx.selected}
                              onChange={() => handleToggleSelect(tx.id)}
                              disabled={!tx.isValid}
                              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 rounded-sm cursor-pointer"
                            />

                            {/* Date Field */}
                            <div className="w-28 shrink-0">
                              <input
                                type="text"
                                value={tx.date}
                                onChange={(e) => handleUpdateTransaction(tx.id, { date: e.target.value })}
                                className="w-full px-2 py-1 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                                placeholder="YYYY-MM-DD"
                              />
                            </div>

                            {/* Narration & Merchant */}
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                value={tx.merchant}
                                onChange={(e) => handleUpdateTransaction(tx.id, { merchant: e.target.value })}
                                className="w-full px-2 py-1 font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:bg-white rounded-xs focus:outline-none"
                                placeholder="Merchant / Narration"
                              />
                              <div className="text-[10px] text-slate-400 truncate mt-0.5 px-0.5">
                                {tx.description}
                                {tx.referenceNumber ? ` • Ref: ${tx.referenceNumber}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0 justify-between sm:justify-end">
                            {/* Income / Expense / Transfer Toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleType(tx.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                                tx.type === 'income'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : tx.type === 'transfer'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                              title="Click to toggle Income / Expense / Transfer"
                            >
                              {tx.type}
                            </button>

                            {/* Amount Input */}
                            <div className="relative w-28">
                              <span className="absolute left-2 top-1 text-slate-400 font-mono text-xs">
                                {symbol}
                              </span>
                              <input
                                type="number"
                                step="any"
                                value={Math.abs(tx.amount) || ''}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  handleUpdateTransaction(tx.id, {
                                    amount: tx.type === 'expense' ? -Math.abs(val) : Math.abs(val),
                                  });
                                }}
                                className="w-full pl-6 pr-2 py-1 font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded-lg text-right focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            {/* Category Selector */}
                            <select
                              value={tx.category}
                              onChange={(e) => handleUpdateTransaction(tx.id, { category: e.target.value })}
                              className="px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {STANDARD_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>

                            {/* Status Badge */}
                            {tx.isDuplicate && (
                              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-md">
                                Duplicate
                              </span>
                            )}
                            {!tx.isValid && (
                              <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-800 rounded-md">
                                Error
                              </span>
                            )}

                            {/* Delete Row Action */}
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(tx.id)}
                              className="text-slate-300 hover:text-rose-500 p-1 transition-colors cursor-pointer"
                              title="Exclude from import"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Success Summary */}
          {step === 'summary' && importSummary && (
            <div className="py-8 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Statement Imported Successfully!</h3>
              <p className="text-xs text-slate-500 mt-1 mb-6">
                Your authenticated transactions ledger and dashboard metrics have been updated with authentic records.
              </p>

              <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 grid grid-cols-2 gap-3 text-left mb-6">
                <div>
                  <span className="text-[11px] text-slate-500 block">Source File</span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {importSummary.fileName}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Detected</span>
                  <span className="text-xs font-bold text-slate-800">
                    {importSummary.totalDetected} rows
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-emerald-700 block font-semibold">Successfully Saved</span>
                  <span className="text-xs font-bold text-emerald-700">
                    +{importSummary.importedCount} transactions
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-amber-700 block font-semibold">Skipped / Duplicates</span>
                  <span className="text-xs font-bold text-amber-700">
                    {importSummary.duplicateCount + importSummary.skippedCount}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                View Ledger & Financial Overview
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {step === 'preview' && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Ready to import <span className="font-bold text-slate-800">{totalSelected}</span> of{' '}
              <span className="font-semibold text-slate-700">{totalDetected}</span> records.
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={totalSelected === 0 || isSubmitting}
                onClick={handleConfirmImport}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving to Ledger...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Import ({totalSelected})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
