/**
 * Formata um valor numérico como moeda EUR com 2 casas decimais
 * @param value - Valor numérico a ser formatado
 * @returns String formatada como €XX.XX
 */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return '€0.00';
  }
  
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

/**
 * Formata um valor para exibição simples com 2 casas decimais
 * @param value - Valor numérico a ser formatado
 * @returns String formatada como XX.XX
 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return '0.00';
  }
  
  return value.toFixed(2);
}