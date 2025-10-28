// Traduções para a página pública de orçamento (sem autenticação)
// Suporta: Português (PT), Alemão (DE) e Espanhol (ES)

import { useState } from 'react';

export type Language = 'pt' | 'de' | 'es';

interface Translations {
  [key: string]: string;
}

const translations: Record<Language, Translations> = {
  pt: {
    // Header
    'header.company': 'EURO DENT',
    'header.subtitle': 'EXPERTS',
    'header.downloadPDF': 'Baixar PDF',
    'header.downloadAllImages': 'Baixar Todas',
    
    // Loading states
    'loading.budget': 'Carregando orçamento...',
    
    // Error messages
    'error.notFound': 'Orçamento não encontrado',
    'error.invalidLink': 'Link inválido ou expirado',
    
    // Budget details
    'budget.client': 'Cliente',
    'budget.date': 'Data',
    'budget.vehicle': 'Veículo',
    'budget.plate': 'Placa',
    'budget.chassis': 'Número do Chassi',
    'budget.notInformed': 'Não informado',
    'budget.status': 'Status',
    
    // Vehicle damage
    'damage.title': 'Danos do Veículo',
    'damage.specialMaterials': 'MATERIAIS ESPECIAIS',
    'damage.aluminum': 'Alumínio',
    'damage.glue': 'Cola',
    'damage.paint': 'Pintura',
    
    // Vehicle parts (using same keys as database)
    'parts.pLamaE': 'Para-lama Esq.',
    'parts.capo': 'Capô',
    'parts.pLamaD': 'Para-lama Dir.',
    'parts.colunaE': 'Coluna Esq.',
    'parts.teto': 'Teto',
    'parts.colunaD': 'Coluna Dir.',
    'parts.pDiantE': 'Porta Diant. Esq.',
    'parts.pDiantD': 'Porta Diant. Dir.',
    'parts.pTrasE': 'Porta Tras. Esq.',
    'parts.pMalasS': 'Tampa Mala S',
    'parts.pTrasD': 'Porta Tras. Dir.',
    'parts.lateralE': 'Lateral Esq.',
    'parts.pMalasI': 'Tampa Mala I',
    'parts.lateralD': 'Lateral Dir.',
    
    // Images section
    'images.title': 'Imagens do Veículo',
    'images.count': 'imagens',
    'images.noImages': 'Nenhuma imagem disponível',
    'images.previous': 'Anterior',
    'images.next': 'Próxima',
    'images.close': 'Fechar',
    
    // Toast messages
    'toast.downloadStarted': 'Download iniciado',
    'toast.downloadingImages': 'Baixando {count} imagem(ns)...',
    'toast.pdfGenerated': 'PDF gerado',
    'toast.pdfSuccess': 'O orçamento foi baixado com sucesso',
    'toast.pdfError': 'Erro ao gerar PDF',
    'toast.pdfErrorDesc': 'Não foi possível gerar o PDF do orçamento',
    
    // PDF specific translations (for BudgetPDFGenerator)
    'budgets.client': 'Cliente',
    'budgets.date': 'Data',
    'budgets.vehicle': 'Veículo',
    'budgets.plate': 'Placa',
    'budgets.pdf.chassisNumber': 'Número do Chassi',
    'budgets.pdf.notInformed': 'Não informado',
    'budgets.form.vehicleDamageTitle': 'Danos do Veículo',
    'budgets.form.specialMaterials': 'MATERIAIS ESPECIAIS',
    'budgets.form.aluminum': 'Alumínio',
    'budgets.form.glue': 'Cola',
    'budgets.form.paint': 'Pintura',
    'budgets.vehicleParts.pLamaE': 'Para-lama Esq.',
    'budgets.vehicleParts.capo': 'Capô',
    'budgets.vehicleParts.pLamaD': 'Para-lama Dir.',
    'budgets.vehicleParts.colunaE': 'Coluna Esq.',
    'budgets.vehicleParts.teto': 'Teto',
    'budgets.vehicleParts.colunaD': 'Coluna Dir.',
    'budgets.vehicleParts.pDiantE': 'Porta Diant. Esq.',
    'budgets.vehicleParts.pDiantD': 'Porta Diant. Dir.',
    'budgets.vehicleParts.pTrasE': 'Porta Tras. Esq.',
    'budgets.vehicleParts.pMalasS': 'Tampa Mala S',
    'budgets.vehicleParts.pTrasD': 'Porta Tras. Dir.',
    'budgets.vehicleParts.lateralE': 'Lateral Esq.',
    'budgets.vehicleParts.pMalasI': 'Tampa Mala I',
    'budgets.vehicleParts.lateralD': 'Lateral Dir.',
  },
  
  de: {
    // Header
    'header.company': 'EURO DENT',
    'header.subtitle': 'EXPERTS',
    'header.downloadPDF': 'PDF herunterladen',
    'header.downloadAllImages': 'Alle herunterladen',
    
    // Loading states
    'loading.budget': 'Kostenvoranschlag wird geladen...',
    
    // Error messages
    'error.notFound': 'Kostenvoranschlag nicht gefunden',
    'error.invalidLink': 'Ungültiger oder abgelaufener Link',
    
    // Budget details
    'budget.client': 'Kunde',
    'budget.date': 'Datum',
    'budget.vehicle': 'Fahrzeug',
    'budget.plate': 'Kennzeichen',
    'budget.chassis': 'Fahrgestellnummer',
    'budget.notInformed': 'Nicht angegeben',
    'budget.status': 'Status',
    
    // Vehicle damage
    'damage.title': 'Fahrzeugschäden',
    'damage.specialMaterials': 'SPEZIELLE MATERIALIEN',
    'damage.aluminum': 'Aluminium',
    'damage.glue': 'Kleber',
    'damage.paint': 'Lackierung',
    
    // Vehicle parts (using same keys as database)
    'parts.pLamaE': 'Kotflügel vorn links',
    'parts.capo': 'Motorhaube',
    'parts.pLamaD': 'Kotflügel vorn rechts',
    'parts.colunaE': 'A-Säule links',
    'parts.teto': 'Dach',
    'parts.colunaD': 'A-Säule rechts',
    'parts.pDiantE': 'Vordertür links',
    'parts.pDiantD': 'Vordertür rechts',
    'parts.pTrasE': 'Hintertür links',
    'parts.pMalasS': 'Kofferraumdeckel S',
    'parts.pTrasD': 'Hintertür rechts',
    'parts.lateralE': 'Seitenteil links',
    'parts.pMalasI': 'Kofferraumdeckel I',
    'parts.lateralD': 'Seitenteil rechts',
    
    // Images section
    'images.title': 'Fahrzeugbilder',
    'images.count': 'Bilder',
    'images.noImages': 'Keine Bilder verfügbar',
    'images.previous': 'Zurück',
    'images.next': 'Weiter',
    'images.close': 'Schließen',
    
    // Toast messages
    'toast.downloadStarted': 'Download gestartet',
    'toast.downloadingImages': '{count} Bild(er) werden heruntergeladen...',
    'toast.pdfGenerated': 'PDF erstellt',
    'toast.pdfSuccess': 'Der Kostenvoranschlag wurde erfolgreich heruntergeladen',
    'toast.pdfError': 'Fehler beim Erstellen des PDFs',
    'toast.pdfErrorDesc': 'Das PDF konnte nicht erstellt werden',
    
    // PDF specific translations
    'budgets.client': 'Kunde',
    'budgets.date': 'Datum',
    'budgets.vehicle': 'Fahrzeug',
    'budgets.plate': 'Kennzeichen',
    'budgets.pdf.chassisNumber': 'Fahrgestellnummer',
    'budgets.pdf.notInformed': 'Nicht angegeben',
    'budgets.form.vehicleDamageTitle': 'Fahrzeugschäden',
    'budgets.form.specialMaterials': 'SPEZIELLE MATERIALIEN',
    'budgets.form.aluminum': 'Aluminium',
    'budgets.form.glue': 'Kleber',
    'budgets.form.paint': 'Lackierung',
    'budgets.vehicleParts.pLamaE': 'Kotflügel vorn links',
    'budgets.vehicleParts.capo': 'Motorhaube',
    'budgets.vehicleParts.pLamaD': 'Kotflügel vorn rechts',
    'budgets.vehicleParts.colunaE': 'A-Säule links',
    'budgets.vehicleParts.teto': 'Dach',
    'budgets.vehicleParts.colunaD': 'A-Säule rechts',
    'budgets.vehicleParts.pDiantE': 'Vordertür links',
    'budgets.vehicleParts.pDiantD': 'Vordertür rechts',
    'budgets.vehicleParts.pTrasE': 'Hintertür links',
    'budgets.vehicleParts.pMalasS': 'Kofferraumdeckel S',
    'budgets.vehicleParts.pTrasD': 'Hintertür rechts',
    'budgets.vehicleParts.lateralE': 'Seitenteil links',
    'budgets.vehicleParts.pMalasI': 'Kofferraumdeckel I',
    'budgets.vehicleParts.lateralD': 'Seitenteil rechts',
  },
  
  es: {
    // Header
    'header.company': 'EURO DENT',
    'header.subtitle': 'EXPERTS',
    'header.downloadPDF': 'Descargar PDF',
    'header.downloadAllImages': 'Descargar Todas',
    
    // Loading states
    'loading.budget': 'Cargando presupuesto...',
    
    // Error messages
    'error.notFound': 'Presupuesto no encontrado',
    'error.invalidLink': 'Enlace inválido o caducado',
    
    // Budget details
    'budget.client': 'Cliente',
    'budget.date': 'Fecha',
    'budget.vehicle': 'Vehículo',
    'budget.plate': 'Matrícula',
    'budget.chassis': 'Número de Chasis',
    'budget.notInformed': 'No informado',
    'budget.status': 'Estado',
    
    // Vehicle damage
    'damage.title': 'Daños del Vehículo',
    'damage.specialMaterials': 'MATERIALES ESPECIALES',
    'damage.aluminum': 'Aluminio',
    'damage.glue': 'Pegamento',
    'damage.paint': 'Pintura',
    
    // Vehicle parts (using same keys as database)
    'parts.pLamaE': 'Guardabarros Del. Izq.',
    'parts.capo': 'Capó',
    'parts.pLamaD': 'Guardabarros Del. Der.',
    'parts.colunaE': 'Columna Izq.',
    'parts.teto': 'Techo',
    'parts.colunaD': 'Columna Der.',
    'parts.pDiantE': 'Puerta Del. Izq.',
    'parts.pDiantD': 'Puerta Del. Der.',
    'parts.pTrasE': 'Puerta Tras. Izq.',
    'parts.pMalasS': 'Tapa Maletero S',
    'parts.pTrasD': 'Puerta Tras. Der.',
    'parts.lateralE': 'Lateral Izq.',
    'parts.pMalasI': 'Tapa Maletero I',
    'parts.lateralD': 'Lateral Der.',
    
    // Images section
    'images.title': 'Imágenes del Vehículo',
    'images.count': 'imágenes',
    'images.noImages': 'No hay imágenes disponibles',
    'images.previous': 'Anterior',
    'images.next': 'Siguiente',
    'images.close': 'Cerrar',
    
    // Toast messages
    'toast.downloadStarted': 'Descarga iniciada',
    'toast.downloadingImages': 'Descargando {count} imagen(es)...',
    'toast.pdfGenerated': 'PDF generado',
    'toast.pdfSuccess': 'El presupuesto se descargó correctamente',
    'toast.pdfError': 'Error al generar PDF',
    'toast.pdfErrorDesc': 'No se pudo generar el PDF del presupuesto',
    
    // PDF specific translations
    'budgets.client': 'Cliente',
    'budgets.date': 'Fecha',
    'budgets.vehicle': 'Vehículo',
    'budgets.plate': 'Matrícula',
    'budgets.pdf.chassisNumber': 'Número de Chasis',
    'budgets.pdf.notInformed': 'No informado',
    'budgets.form.vehicleDamageTitle': 'Daños del Vehículo',
    'budgets.form.specialMaterials': 'MATERIALES ESPECIALES',
    'budgets.form.aluminum': 'Aluminio',
    'budgets.form.glue': 'Pegamento',
    'budgets.form.paint': 'Pintura',
    'budgets.vehicleParts.pLamaE': 'Guardabarros Del. Izq.',
    'budgets.vehicleParts.capo': 'Capó',
    'budgets.vehicleParts.pLamaD': 'Guardabarros Del. Der.',
    'budgets.vehicleParts.colunaE': 'Columna Izq.',
    'budgets.vehicleParts.teto': 'Techo',
    'budgets.vehicleParts.colunaD': 'Columna Der.',
    'budgets.vehicleParts.pDiantE': 'Puerta Del. Izq.',
    'budgets.vehicleParts.pDiantD': 'Puerta Del. Der.',
    'budgets.vehicleParts.pTrasE': 'Puerta Tras. Izq.',
    'budgets.vehicleParts.pMalasS': 'Tapa Maletero S',
    'budgets.vehicleParts.pTrasD': 'Puerta Tras. Der.',
    'budgets.vehicleParts.lateralE': 'Lateral Izq.',
    'budgets.vehicleParts.pMalasI': 'Tapa Maletero I',
    'budgets.vehicleParts.lateralD': 'Lateral Der.',
  }
};

// Detecção automática do idioma do navegador
export function detectBrowserLanguage(): Language {
  // Guard against SSR/non-browser contexts
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'pt'; // Default para português
  }
  
  const browserLang = navigator.language.toLowerCase();
  
  if (browserLang.startsWith('pt')) return 'pt';
  if (browserLang.startsWith('de')) return 'de';
  if (browserLang.startsWith('es')) return 'es';
  
  return 'pt'; // Default para português
}

// Hook personalizado para tradução na página pública
export function usePublicTranslation(initialLanguage?: Language) {
  const [language, setLanguage] = useState<Language>(() => {
    // Guard against SSR/non-browser contexts
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return initialLanguage || 'pt';
    }
    
    // 1. Tenta carregar do localStorage
    const saved = localStorage.getItem('publicBudgetLanguage') as Language;
    if (saved && ['pt', 'de', 'es'].includes(saved)) {
      return saved;
    }
    
    // 2. Usa idioma inicial se fornecido
    if (initialLanguage) {
      return initialLanguage;
    }
    
    // 3. Detecta do navegador
    return detectBrowserLanguage();
  });
  
  // Salva preferência no localStorage quando mudar
  const changeLanguage = (newLang: Language) => {
    setLanguage(newLang);
    
    // Guard against SSR/non-browser contexts
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('publicBudgetLanguage', newLang);
    }
  };
  
  // Função de tradução
  const t = (key: string, params?: Record<string, any>): string => {
    const langTranslations = translations[language] || translations.pt;
    let translation = langTranslations[key] || key;
    
    // Suporte a interpolação de variáveis: {count}, {name}, etc.
    if (params) {
      Object.keys(params).forEach(param => {
        translation = translation.replace(`{${param}}`, String(params[param]));
      });
    }
    
    return translation;
  };
  
  return { t, language, changeLanguage, availableLanguages: ['pt', 'de', 'es'] as Language[] };
}

// Exporta as traduções para uso direto (ex: no PDF generator)
export { translations };
