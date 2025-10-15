import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Importar os recursos de tradução
import ptBR from './locales/pt-BR.json';
import de from './locales/de.json';
import es from './locales/es.json';

const resources = {
  'pt-BR': {
    translation: ptBR
  },
  de: {
    translation: de
  },
  es: {
    translation: es
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'pt-BR',
    lng: 'pt-BR', // idioma padrão
    debug: false,

    interpolation: {
      escapeValue: false,
    },

    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

// Função para mudar idioma programaticamente
export const changeLanguage = (language: string) => {
  return i18n.changeLanguage(language);
};

// Função para obter idioma atual
export const getCurrentLanguage = () => {
  return i18n.language;
};

// Função para obter idiomas disponíveis
export const getAvailableLanguages = () => {
  return Object.keys(resources);
};

export default i18n;