import { MealType, ThemeMode } from '../types';

export interface AppThemeColors {
  mode: ThemeMode;
  mealType: MealType;
  gradientColors: [string, string, string];
  headerBg: string;
  primary: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  priceColor: string;
  cardBg: string;
  cardBorder: string;
  surfaceBg: string;
  surfaceText: string;
  surfaceMuted: string;
  inputBg: string;
  inputBorder: string;
  navBg: string;
  navInactive: string;
  separatorColor: string;
  bannerBg: string;
  statusPreparing: string;
  statusOnTheWay: string;
  statusDelivered: string;
  badgeSuccess: string;
  badgeDanger: string;
}

export const ORANGE_LUNCH_THEME: AppThemeColors = {
  mode: 'orange',
  mealType: 'lunch',
  gradientColors: ['#FF9A56', '#FFAD56', '#FFC947'],
  headerBg: 'rgba(255, 146, 76, 0.94)',
  primary: '#FF6B35',
  secondary: '#F7931E',
  textPrimary: '#2C3E50',
  textSecondary: '#34495E',
  textMuted: '#5D6D7E',
  priceColor: '#D63E2D',
  cardBg: 'rgba(255, 255, 255, 0.42)',
  cardBorder: 'rgba(255, 255, 255, 0.65)',
  surfaceBg: '#FFFFFF',
  surfaceText: '#2C3E50',
  surfaceMuted: '#6C7A89',
  inputBg: 'rgba(255, 255, 255, 0.45)',
  inputBorder: 'rgba(255, 255, 255, 0.65)',
  navBg: 'rgba(255, 255, 255, 0.97)',
  navInactive: '#666666',
  separatorColor: '#FF6B35',
  bannerBg: '#FF7A3D',
  statusPreparing: '#FF6B35',
  statusOnTheWay: '#3498DB',
  statusDelivered: '#27AE60',
  badgeSuccess: '#27AE60',
  badgeDanger: '#E74C3C',
};

export const DARK_DINNER_THEME: AppThemeColors = {
  mode: 'dark',
  mealType: 'dinner',
  gradientColors: ['#1A1A2E', '#16213E', '#0F3460'],
  headerBg: 'rgba(26, 26, 46, 0.95)',
  primary: '#6366F1',
  secondary: '#8B5CF6',
  textPrimary: '#E8E8E8',
  textSecondary: '#C4C9D4',
  textMuted: '#94A3B8',
  priceColor: '#F39C12',
  cardBg: 'rgba(255, 255, 255, 0.11)',
  cardBorder: 'rgba(255, 255, 255, 0.22)',
  surfaceBg: '#1E2746',
  surfaceText: '#F1F5F9',
  surfaceMuted: '#94A3B8',
  inputBg: 'rgba(255, 255, 255, 0.12)',
  inputBorder: 'rgba(255, 255, 255, 0.24)',
  navBg: 'rgba(18, 24, 46, 0.97)',
  navInactive: '#94A3B8',
  separatorColor: '#6366F1',
  bannerBg: '#4F46E5',
  statusPreparing: '#F39C12',
  statusOnTheWay: '#3498DB',
  statusDelivered: '#27AE60',
  badgeSuccess: '#27AE60',
  badgeDanger: '#EF4444',
};

export function getTimeBasedMealType(date: Date = new Date()): MealType {
  const hour = date.getHours();
  // Lunch: 1:00 AM to 2:59 PM (1 <= hour < 15); Dinner: 3:00 PM to 12:59 AM
  return hour >= 1 && hour < 15 ? 'lunch' : 'dinner';
}

export function getMsUntilNextMealSwitch(date: Date = new Date()): number {
  const next = new Date(date.getTime());
  const hour = date.getHours();
  if (hour >= 1 && hour < 15) {
    // Next switch is today at 3:00 PM (15:00)
    next.setHours(15, 0, 0, 50);
  } else {
    // Next switch is 1:00 AM (same day if hour < 1, else tomorrow)
    if (hour >= 15) {
      next.setDate(next.getDate() + 1);
    }
    next.setHours(1, 0, 0, 50);
  }
  return Math.max(1000, next.getTime() - date.getTime());
}

export function getThemeForMeal(mealType: MealType): AppThemeColors {
  return mealType === 'dinner' ? DARK_DINNER_THEME : ORANGE_LUNCH_THEME;
}
