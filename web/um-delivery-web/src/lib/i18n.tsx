'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

// ==========================================
// Locale Types
// ==========================================

export type Locale = 'en' | 'ms';

export interface Translations {
    // Common
    app_name: string;
    loading: string;
    error: string;
    retry: string;
    save: string;
    cancel: string;
    confirm: string;
    delete: string;
    search: string;
    filter: string;
    close: string;
    back: string;
    next: string;
    done: string;

    // Navigation
    nav_dashboard: string;
    nav_orders: string;
    nav_drivers: string;
    nav_dispatch: string;
    nav_map: string;
    nav_settings: string;
    nav_logout: string;

    // Auth
    auth_login: string;
    auth_logout: string;
    auth_select_role: string;
    auth_admin: string;
    auth_driver: string;
    auth_student: string;

    // Orders
    order_pending: string;
    order_assigned: string;
    order_picked_up: string;
    order_delivering: string;
    order_delivered: string;
    order_cancelled: string;
    order_failed: string;
    order_urgent: string;
    order_normal: string;
    order_low: string;
    order_new: string;
    order_pickup: string;
    order_delivery: string;
    order_track: string;

    // Dispatch
    dispatch_title: string;
    dispatch_pending_queue: string;
    dispatch_assign: string;
    dispatch_unassign: string;
    dispatch_assigned_success: string;
    dispatch_no_pending: string;

    // Driver
    driver_available: string;
    driver_delivering: string;
    driver_offline: string;
    driver_current_order: string;
    driver_no_active: string;
    driver_mark_picked_up: string;
    driver_mark_delivered: string;

    // Time
    time_now: string;
    time_min_ago: string;
    time_mins_ago: string;
    time_hour_ago: string;
    time_hours_ago: string;
    time_updated: string;
    time_eta: string;
}

// ==========================================
// Translation Data
// ==========================================

const translations: Record<Locale, Translations> = {
    en: {
        // Common
        app_name: 'UM Delivery',
        loading: 'Loading...',
        error: 'An error occurred',
        retry: 'Retry',
        save: 'Save',
        cancel: 'Cancel',
        confirm: 'Confirm',
        delete: 'Delete',
        search: 'Search',
        filter: 'Filter',
        close: 'Close',
        back: 'Back',
        next: 'Next',
        done: 'Done',

        // Navigation
        nav_dashboard: 'Dashboard',
        nav_orders: 'Orders',
        nav_drivers: 'Drivers',
        nav_dispatch: 'Dispatch',
        nav_map: 'Map',
        nav_settings: 'Settings',
        nav_logout: 'Logout',

        // Auth
        auth_login: 'Login',
        auth_logout: 'Logout',
        auth_select_role: 'Select your role',
        auth_admin: 'Admin',
        auth_driver: 'Driver',
        auth_student: 'Student',

        // Orders
        order_pending: 'Pending',
        order_assigned: 'Assigned',
        order_picked_up: 'Picked Up',
        order_delivering: 'Delivering',
        order_delivered: 'Delivered',
        order_cancelled: 'Cancelled',
        order_failed: 'Failed',
        order_urgent: 'Urgent',
        order_normal: 'Normal',
        order_low: 'Low Priority',
        order_new: 'New Order',
        order_pickup: 'Pickup',
        order_delivery: 'Delivery',
        order_track: 'Track Order',

        // Dispatch
        dispatch_title: 'Dispatch Center',
        dispatch_pending_queue: 'Pending Queue',
        dispatch_assign: 'Assign',
        dispatch_unassign: 'Unassign',
        dispatch_assigned_success: 'Order assigned successfully',
        dispatch_no_pending: 'No pending orders',

        // Driver
        driver_available: 'Available',
        driver_delivering: 'Delivering',
        driver_offline: 'Offline',
        driver_current_order: 'Current Order',
        driver_no_active: 'No active delivery',
        driver_mark_picked_up: 'Mark as Picked Up',
        driver_mark_delivered: 'Mark as Delivered',

        // Time
        time_now: 'Just now',
        time_min_ago: 'min ago',
        time_mins_ago: 'mins ago',
        time_hour_ago: 'hour ago',
        time_hours_ago: 'hours ago',
        time_updated: 'Updated',
        time_eta: 'ETA',
    },

    ms: {
        // Common
        app_name: 'UM Penghantaran',
        loading: 'Memuatkan...',
        error: 'Ralat berlaku',
        retry: 'Cuba semula',
        save: 'Simpan',
        cancel: 'Batal',
        confirm: 'Sahkan',
        delete: 'Padam',
        search: 'Cari',
        filter: 'Tapis',
        close: 'Tutup',
        back: 'Kembali',
        next: 'Seterusnya',
        done: 'Selesai',

        // Navigation
        nav_dashboard: 'Papan Pemuka',
        nav_orders: 'Pesanan',
        nav_drivers: 'Penghantar',
        nav_dispatch: 'Penghantaran',
        nav_map: 'Peta',
        nav_settings: 'Tetapan',
        nav_logout: 'Log Keluar',

        // Auth
        auth_login: 'Log Masuk',
        auth_logout: 'Log Keluar',
        auth_select_role: 'Pilih peranan anda',
        auth_admin: 'Pentadbir',
        auth_driver: 'Penghantar',
        auth_student: 'Pelajar',

        // Orders
        order_pending: 'Menunggu',
        order_assigned: 'Ditugaskan',
        order_picked_up: 'Diambil',
        order_delivering: 'Dalam Penghantaran',
        order_delivered: 'Dihantar',
        order_cancelled: 'Dibatalkan',
        order_failed: 'Gagal',
        order_urgent: 'Segera',
        order_normal: 'Biasa',
        order_low: 'Keutamaan Rendah',
        order_new: 'Pesanan Baru',
        order_pickup: 'Ambil',
        order_delivery: 'Hantar',
        order_track: 'Jejak Pesanan',

        // Dispatch
        dispatch_title: 'Pusat Penghantaran',
        dispatch_pending_queue: 'Barisan Menunggu',
        dispatch_assign: 'Tugaskan',
        dispatch_unassign: 'Batal Tugasan',
        dispatch_assigned_success: 'Pesanan berjaya ditugaskan',
        dispatch_no_pending: 'Tiada pesanan menunggu',

        // Driver
        driver_available: 'Tersedia',
        driver_delivering: 'Menghantar',
        driver_offline: 'Luar Talian',
        driver_current_order: 'Pesanan Semasa',
        driver_no_active: 'Tiada penghantaran aktif',
        driver_mark_picked_up: 'Tanda Sudah Diambil',
        driver_mark_delivered: 'Tanda Sudah Dihantar',

        // Time
        time_now: 'Sekarang',
        time_min_ago: 'min lalu',
        time_mins_ago: 'min lalu',
        time_hour_ago: 'jam lalu',
        time_hours_ago: 'jam lalu',
        time_updated: 'Dikemaskini',
        time_eta: 'Anggaran',
    },
};

// ==========================================
// i18n Context
// ==========================================

interface I18nContextType {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    t: (key: keyof Translations) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const STORAGE_KEY = 'um_delivery_locale';

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>('en');

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
        if (stored && ['en', 'ms'].includes(stored)) {
            setLocaleState(stored);
        }
    }, []);

    const setLocale = useCallback((newLocale: Locale) => {
        setLocaleState(newLocale);
        localStorage.setItem(STORAGE_KEY, newLocale);
        document.documentElement.lang = newLocale;
    }, []);

    const t = useCallback((key: keyof Translations): string => {
        return translations[locale][key] || key;
    }, [locale]);

    return (
        <I18nContext.Provider value={{ locale, setLocale, t }}>
            {children}
        </I18nContext.Provider>
    );
}

export function useI18n() {
    const context = useContext(I18nContext);
    if (context === undefined) {
        throw new Error('useI18n must be used within an I18nProvider');
    }
    return context;
}

// Shorthand for translation
export function useT() {
    const { t } = useI18n();
    return t;
}

// ==========================================
// Locale Selector Component
// ==========================================

import { cn } from '@/lib/utils';

const localeNames: Record<Locale, string> = {
    en: 'English',
    ms: 'Bahasa Malaysia',
};

const localeFlags: Record<Locale, string> = {
    en: '🇬🇧',
    ms: '🇲🇾',
};

export function LocaleSelector() {
    const { locale, setLocale } = useI18n();

    return (
        <div className="flex gap-2">
            {(['en', 'ms'] as Locale[]).map((loc) => (
                <button
                    key={loc}
                    onClick={() => setLocale(loc)}
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm',
                        locale === loc
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    )}
                >
                    <span>{localeFlags[loc]}</span>
                    {localeNames[loc]}
                </button>
            ))}
        </div>
    );
}
