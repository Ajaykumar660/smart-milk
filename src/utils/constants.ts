export const APP_NAME = 'Smart Milk Business';
export const APP_VERSION = '1.0.0';

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash / నగదు' },
  { value: 'upi', label: 'UPI / ఫోన్‌పే' },
  { value: 'bank', label: 'Bank Transfer / బ్యాంక్' },
  { value: 'other', label: 'Other / ఇతర' },
] as const;

export const COLORS = {
  primary: '#16a34a',
  primaryLight: '#dcfce7',
  primaryDark: '#15803d',
  secondary: '#0ea5e9',
  warning: '#f59e0b',
  danger: '#ef4444',
  dark: '#1f2937',
  gray: '#6b7280',
};

export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', labelTe: 'డ్యాష్‌బోర్డ్', icon: 'LayoutDashboard' },
  { path: '/customers', label: 'Customers', labelTe: 'కస్టమర్లు', icon: 'Users' },
  { path: '/attendance', label: 'Attendance', labelTe: 'హాజరు', icon: 'CalendarCheck' },
  { path: '/payments', label: 'Payments', labelTe: 'చెల్లింపులు', icon: 'IndianRupee' },
  { path: '/database', label: 'Database', labelTe: 'డేటాబేస్', icon: 'Database' },
  { path: '/export', label: 'Excel Export', labelTe: 'ఎక్స్‌పోర్ట్', icon: 'FileSpreadsheet' },
  { path: '/reports', label: 'Reports', labelTe: 'నివేదికలు', icon: 'BarChart3' },
  { path: '/ai', label: 'AI Assistant', labelTe: 'AI సహాయకుడు', icon: 'Bot' },
  { path: '/settings', label: 'Settings', labelTe: 'సెట్టింగులు', icon: 'Settings' },
];

export const BOTTOM_NAV_ITEMS = [
  { path: '/', label: 'Home', icon: 'LayoutDashboard' },
  { path: '/customers', label: 'Customers', icon: 'Users' },
  { path: '/attendance', label: 'Attendance', icon: 'CalendarCheck' },
  { path: '/payments', label: 'Payments', icon: 'IndianRupee' },
  { path: '/ai', label: 'AI', icon: 'Bot' },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  businessName: 'My Milk Business',
  ownerName: '',
  phone: '',
  address: '',
  aiMode: 'none',
  ollamaUrl: 'http://localhost:11434',
  aiModel: 'llama3',
  apiKey: '',
  language: 'en',
};
