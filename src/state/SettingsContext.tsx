import React, { createContext, useContext, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TemperatureUnit = 'c' | 'f';

type Settings = {
  unit: TemperatureUnit;
  categories: string[];
};

type SettingsContextValue = Settings & {
  setUnit: (unit: TemperatureUnit) => void;
  setCategories: (categories: string[]) => void;
};

const DEFAULT_SETTINGS: Settings = { unit: 'c', categories: ['general'] };

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [unit, setUnitState] = useState<TemperatureUnit>(DEFAULT_SETTINGS.unit);
  const [categories, setCategoriesState] = useState<string[]>(DEFAULT_SETTINGS.categories);

  const setUnit = (next: TemperatureUnit) => {
    setUnitState(next);
    AsyncStorage.setItem('settings:unit', next).catch(() => {});
  };

  const setCategories = (next: string[]) => {
    setCategoriesState(next);
    AsyncStorage.setItem('settings:categories', JSON.stringify(next)).catch(() => {});
  };

  const value = useMemo<SettingsContextValue>(() => ({ unit, categories, setUnit, setCategories }), [unit, categories]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = (): SettingsContextValue => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};


