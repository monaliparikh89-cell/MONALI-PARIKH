import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(date: any) {
  if (!date) return '--:--';
  const d = date instanceof Date ? date : date.toDate();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(date: any) {
  if (!date) return '--/--/--';
  const d = date instanceof Date ? date : date.toDate();
  return d.toLocaleDateString();
}
