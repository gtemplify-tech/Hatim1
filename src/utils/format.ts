export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('bn-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount).replace('BDT', '\u09F3');
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

export function formatDateBn(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function getMonthName(month: number): string {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return months[month - 1] || '';
}

export function getMonthNameBn(month: number): string {
  const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  return months[month - 1] || '';
}

export function generateInvoiceNo(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `INV-${year}${month}${day}-${random}`;
}

export function generateSiNo(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `SI-${year}-${month}-${random}`;
}

export function generateProductCode(prefix: string = 'PRD'): string {
  const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  return `${prefix}-${random}`;
}

export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'received':
    case 'available':
      return 'bg-green-100 text-green-800';
    case 'pending':
    case 'upcoming':
      return 'bg-purple-100 text-purple-800';
    case 'partial':
      return 'bg-yellow-100 text-yellow-800';
    case 'low_stock':
      return 'bg-orange-100 text-orange-800';
    case 'out_of_stock':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export function getStatusText(status: string, lang: 'en' | 'bn' = 'en'): string {
  const texts: Record<string, { en: string; bn: string }> = {
    received: { en: 'Received', bn: 'প্রাপ্ত' },
    pending: { en: 'Pending', bn: 'বিচারাধীন' },
    partial: { en: 'Partial', bn: 'আংশিক' },
    available: { en: 'Available', bn: 'উপলব্ধ' },
    upcoming: { en: 'Upcoming', bn: 'আসন্ন' },
    low_stock: { en: 'Low Stock', bn: 'স্টক কম' },
    out_of_stock: { en: 'Out of Stock', bn: 'স্টক নেই' },
  };
  return texts[status]?.[lang] || status;
}

export function downloadPDF(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printInvoice(): void {
  window.print();
}
