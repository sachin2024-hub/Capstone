import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

export type Language = 'en' | 'fil';

type Strings = {
  status_Pending: string;
  status_InProgress: string;
  status_EnRoute: string;
  status_Arrived: string;
  status_Resolved: string;
  status_Cancelled: string;

  myAlerts: string;
  activeAlerts: string;
  totalIncidents: string;
  autoUpdates: string;
  noAlertsTitle: string;
  noAlertsText: string;
  retry: string;
  priority: string;
  dispatch: string;
  responder: string;

  settings: string;
  language: string;
  languageDesc: string;
  archive: string;
  archiveDesc: string;
  archiveEmpty: string;
  archiveEmptyText: string;
  profile: string;
  appInfo: string;
  version: string;
  clearData: string;
};

const EN: Strings = {
  status_Pending: '⏳ Waiting for dispatch from DRRMO...',
  status_InProgress: '📡 Dispatched — responders are being prepared',
  status_EnRoute: '🚑 Responders are on their way to you!',
  status_Arrived: '✅ Responders have arrived at your location!',
  status_Resolved: '🏁 Emergency has been resolved',
  status_Cancelled: '❌ Incident was cancelled',

  myAlerts: 'My Alerts',
  activeAlerts: 'active alert',
  totalIncidents: 'total incident',
  autoUpdates: 'auto-updates every 10s',
  noAlertsTitle: 'No alerts yet',
  noAlertsText: 'When you send an SOS, your incidents will appear here.',
  retry: 'Retry',
  priority: 'Priority',
  dispatch: 'Dispatch',
  responder: 'Responder',

  settings: 'Settings',
  language: 'Language',
  languageDesc: 'Choose your preferred language',
  archive: 'Archive',
  archiveDesc: 'Resolved & cancelled incidents',
  archiveEmpty: 'No archived incidents',
  archiveEmptyText: 'Resolved and cancelled incidents will appear here.',
  profile: 'Profile',
  appInfo: 'App Information',
  version: 'Version',
  clearData: 'Clear App Data',
};

const FIL: Strings = {
  status_Pending: '⏳ Naghihintay ng dispatch mula sa DRRMO...',
  status_InProgress: '📡 Na-dispatch na — inihahanda ang mga responders',
  status_EnRoute: '🚑 Padulong na ang ambulance/responders!',
  status_Arrived: '✅ Nakarating na ang mga responders sa iyong lokasyon!',
  status_Resolved: '🏁 Naresolba na ang emergency',
  status_Cancelled: '❌ Kinansela ang insidente',

  myAlerts: 'Aking Mga Alerto',
  activeAlerts: 'aktibong alerto',
  totalIncidents: 'kabuuang insidente',
  autoUpdates: 'auto-update bawat 10s',
  noAlertsTitle: 'Wala pang alerto',
  noAlertsText: 'Kapag nagpadala ka ng SOS, lalabas dito ang iyong mga insidente.',
  retry: 'Subukang Muli',
  priority: 'Priyoridad',
  dispatch: 'Dispatch',
  responder: 'Responder',

  settings: 'Mga Setting',
  language: 'Wika',
  languageDesc: 'Piliin ang iyong gustong wika',
  archive: 'Archive',
  archiveDesc: 'Mga resolved at cancelled na insidente',
  archiveEmpty: 'Walang naka-archive na insidente',
  archiveEmptyText: 'Ang mga resolved at cancelled na insidente ay lalabas dito.',
  profile: 'Profile',
  appInfo: 'Impormasyon ng App',
  version: 'Bersyon',
  clearData: 'I-clear ang Data ng App',
};

export const STRINGS: Record<Language, Strings> = { en: EN, fil: FIL };

type LanguageContextType = {
  lang: Language;
  t: Strings;
  setLang: (l: Language) => void;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  t: EN,
  setLang: () => {},
});

const LANG_KEY = 'app_language';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    SecureStore.getItemAsync(LANG_KEY).then((val) => {
      if (val === 'en' || val === 'fil') setLangState(val);
    });
  }, []);

  const setLang = async (l: Language) => {
    setLangState(l);
    await SecureStore.setItemAsync(LANG_KEY, l);
  };

  return (
    <LanguageContext.Provider value={{ lang, t: STRINGS[lang], setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
