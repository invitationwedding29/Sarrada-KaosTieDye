// Mengimpor createContext, useContext, useEffect, dan useState untuk manajemen akun lokal
import { createContext, useContext, useEffect, useState } from 'react';

const ACCOUNT_STORAGE_KEY = 'sarrada_account';
const AccountContext = createContext(null);

// Menormalkan nomor HP Indonesia (08... atau 62...) menjadi format 62...
export function normalizePhoneNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

// Validasi data akun pembeli (Nama wajib, No HP 9-15 digit, Email opsional)
export function validateAccountInput({ nama, noHp, email }) {
  const errors = {};
  if (!nama || !nama.trim()) {
    errors.nama = 'Nama lengkap wajib diisi.';
  }

  const rawDigits = String(noHp || '').replace(/\D/g, '');
  if (!rawDigits) {
    errors.noHp = 'Nomor HP aktif wajib diisi.';
  } else if (rawDigits.length < 9 || rawDigits.length > 15) {
    errors.noHp = 'Nomor HP harus terdiri dari 9 hingga 15 digit angka.';
  } else if (!rawDigits.startsWith('08') && !rawDigits.startsWith('62')) {
    errors.noHp = 'Nomor HP harus diawali 08 atau 62.';
  }

  if (!email || !email.trim()) {
    errors.email = 'Email wajib diisi.';
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errors.email = 'Format email tidak valid.';
    }
  }

  return errors;
}

export function AccountProvider({ children }) {
  const [storageError, setStorageError] = useState('');
  const [account, setAccount] = useState(() => {
    try {
      const saved = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (account) {
        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
      } else {
        localStorage.removeItem(ACCOUNT_STORAGE_KEY);
      }
      setStorageError('');
    } catch {
      setStorageError(
        'Penyimpanan browser (localStorage) diblokir. Data akun hanya bertahan selama halaman belum dimuat ulang.'
      );
    }
  }, [account]);

  const saveAccount = ({ nama, noHp, email }) => {
    const normalized = {
      nama: nama.trim(),
      noHp: normalizePhoneNumber(noHp),
      email: email ? email.trim() : '',
    };
    setAccount(normalized);
    return normalized;
  };

  const updateAccount = (data) => saveAccount(data);

  const logout = () => {
    setAccount(null);
  };

  return (
    <AccountContext.Provider
      value={{ account, storageError, saveAccount, updateAccount, logout }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount harus digunakan di dalam AccountProvider');
  }
  return ctx;
}
