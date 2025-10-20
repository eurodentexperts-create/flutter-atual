import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import html2canvas from "html2canvas";

interface ExportOptions {
  data: any[];
  title: string;
  filters?: any;
  userRole?: string;
  t: any;
  locale?: string;
  type?: "analytics" | "services" | "technicians" | "revenue";
  translations?: {
    serviceTypes?: Record<string, string>;
    status?: Record<string, string>;
  };
  captureElements?: string[]; // IDs dos elementos HTML para capturar
}

const getServiceTypeLabel = (type: string, t: any, translations?: Record<string, string>): string => {
  if (translations && translations[type]) {
    return translations[type];
  }
  
  const paths = [
    `serviceTypes.${type}`,
    `serviceOrders.serviceTypes.${type}`,
    `reports.serviceTypes.${type}`,
    `services.serviceTypes.${type}`
  ];
  
  for (const path of paths) {
    const translated = t(path);
    if (translated && translated !== path) {
      return translated;
    }
  }
  
  return type;
};

const getStatusLabel = (status: string, t: any, translations?: Record<string, string>): string => {
  // First try to use pre-translated values if provided
  if (translations && translations[status]) {
    return translations[status];
  }
  
  return t(`status.${status}`, { defaultValue: status });
};

const formatCurrency = (value: number): string => {
  return `€${value.toFixed(2)}`;
};

async function captureElementAsImage(elementId: string): Promise<string | null> {
  const element = document.getElementById(elementId);
  if (!element) {
    console.warn(`[PDF Export] Element with id "${elementId}" not found - skipping`);
    return null;
  }

  // Verificar se o elemento está visível
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    console.warn(`[PDF Export] Element "${elementId}" has zero dimensions - skipping`);
    return null;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true,
      allowTaint: true,
      foreignObjectRendering: true,
    });
    console.log(`[PDF Export] Successfully captured "${elementId}" (${canvas.width}x${canvas.height})`);
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error(`[PDF Export] Error capturing element "${elementId}":`, error);
    return null;
  }
}

export async function exportToPDF(options: ExportOptions): Promise<void> {
  const { data, title, filters, userRole = "administrator", t, locale = "pt-BR", type = "services", translations, captureElements } = options;

  if (!data || data.length === 0) {
    throw new Error(t("reports.export.noData"));
  }

  try {
    // Capturar imagens dos elementos HTML se fornecidos
    const capturedImages: { [key: string]: string } = {};
    if (captureElements && captureElements.length > 0) {
      console.log(`[PDF Export] Starting capture of ${captureElements.length} elements:`, captureElements);
      
      for (const elementId of captureElements) {
        const imageData = await captureElementAsImage(elementId);
        if (imageData) {
          capturedImages[elementId] = imageData;
        }
      }
      
      console.log(`[PDF Export] Successfully captured ${Object.keys(capturedImages).length} elements:`, Object.keys(capturedImages));
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(18);
    doc.text(t("reports.export.company"), 14, 15);
    
    doc.setFontSize(14);
    doc.text(title, 14, 25);

    doc.setFontSize(9);
    doc.setTextColor(100);
    const generatedDate = `${t("reports.export.generatedAt")}: ${format(new Date(), "dd/MM/yyyy HH:mm")}`;
    doc.text(generatedDate, 14, 32);

    if (filters) {
      let filterText = `${t("common.date")}: ${filters.dateFrom || ""} - ${filters.dateTo || ""}`;
      doc.text(filterText, 14, 37);
    }

    doc.setTextColor(0);

    if (type === "analytics") {
      await exportAnalyticsToPDF(doc, data, t, userRole, translations, capturedImages);
    } else if (type === "services") {
      exportServicesToPDF(doc, data, t, userRole, locale, translations);
    } else if (type === "technicians") {
      exportTechniciansToPDF(doc, data, t);
    }

    const totalPages = (doc as any).internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(
        `${t("common.page") || "Página"} ${i} ${t("common.of") || "de"} ${totalPages}`,
        doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: "center" }
      );
    }

    const fileName = `relatorio-${type}-${format(new Date(), "yyyy-MM-dd-HHmm")}.pdf`;
    
    // Convert PDF to Blob and download using web API
    const pdfArrayBuffer = doc.output('arraybuffer');
    const pdfBlob = new Blob([pdfArrayBuffer], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }, 100);
  } catch (error) {
    console.error("Error generating PDF:", error);
    throw new Error(t("reports.export.error"));
  }
}

async function exportAnalyticsToPDF(
  doc: jsPDF,
  data: any,
  t: any,
  userRole: string,
  translations?: { serviceTypes?: Record<string, string>; status?: Record<string, string> },
  capturedImages?: { [key: string]: string }
) {
  const summary = data.summary || {};
  let currentY = 47;

  // Se temos imagens capturadas, adicioná-las ao PDF
  if (capturedImages && Object.keys(capturedImages).length > 0) {
    doc.setFontSize(12);
    doc.text(t("reports.overview.summary"), 14, currentY);
    currentY += 5;

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const availableWidth = pageWidth - (margin * 2);

    // Adicionar KPIs (cards) se capturados
    if (capturedImages['analytics-kpis']) {
      const imgData = capturedImages['analytics-kpis'];
      const imgWidth = availableWidth;
      const imgHeight = 40; // Altura ajustável
      
      doc.addImage(imgData, 'PNG', margin, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 10;
    }

    // Adicionar gráficos - área e radar
    const chartIds = ['analytics-area-chart', 'analytics-radar-chart'];
    const chartsPerRow = 2;
    const chartWidth = (availableWidth - 10) / chartsPerRow;
    const chartHeight = 70;
    
    let chartX = margin;
    let chartsInRow = 0;

    for (const chartId of chartIds) {
      if (capturedImages[chartId]) {
        doc.addImage(capturedImages[chartId], 'PNG', chartX, currentY, chartWidth, chartHeight);
        chartX += chartWidth + 10;
        chartsInRow++;

        if (chartsInRow === chartsPerRow) {
          currentY += chartHeight + 10;
          chartX = margin;
          chartsInRow = 0;
        }
      }
    }

    // Se há gráficos na linha incompleta, ajustar Y
    if (chartsInRow > 0) {
      currentY += chartHeight + 10;
    }

    // Adicionar tabelas de rankings - 3 colunas
    const rankingIds = ['analytics-top-technicians', 'analytics-top-clients', 'analytics-popular-services'];
    const rankingWidth = (availableWidth - 20) / 3;
    const rankingHeight = 65;
    
    let rankingX = margin;
    let rankingsInRow = 0;

    for (const rankingId of rankingIds) {
      if (capturedImages[rankingId]) {
        doc.addImage(capturedImages[rankingId], 'PNG', rankingX, currentY, rankingWidth, rankingHeight);
        rankingX += rankingWidth + 10;
        rankingsInRow++;
      }
    }

    if (rankingsInRow > 0) {
      currentY += rankingHeight + 10;
    }

    // Adicionar Quick Stats se disponível
    if (capturedImages['analytics-quick-stats']) {
      const imgWidth = availableWidth;
      const imgHeight = 50;
      doc.addImage(capturedImages['analytics-quick-stats'], 'PNG', margin, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 10;
    }
  } else {
    // Fallback: Mostrar resumo em texto se não houver imagens
    doc.setFontSize(12);
    doc.text(t("reports.export.financialSummary"), 14, currentY);
    currentY += 5;

    const summaryData = [
      [t("reports.summary.totalOrders"), summary.totalOrders || 0],
      [t("reports.summary.totalRevenue"), formatCurrency(summary.totalRevenue || 0)],
      [t("dashboard.averageTicket"), formatCurrency(summary.avgOrderValue || 0)],
      [t("reports.summary.completionRate"), `${(summary.completionRate || 0).toFixed(1)}%`],
    ];

    autoTable(doc, {
      head: [[t("common.description"), t("common.value")]],
      body: summaryData,
      startY: currentY,
      theme: "grid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [59, 130, 246] },
      columnStyles: {
        0: { cellWidth: 100 },
        1: { cellWidth: 80, halign: "right" },
      },
    });
  }

  if (data.orders && data.orders.length > 0) {
    const finalY = (doc as any).lastAutoTable?.finalY || currentY;
    doc.setFontSize(12);
    doc.text(t("reports.services.title"), 14, finalY + 10);

    const tableData = data.orders.slice(0, 10).map((order: any) => [
      `#${order.id?.toString().padStart(3, "0")}`,
      order.clientName || "-",
      order.technicianName || "-",
      order.vehicle || "-",
      getServiceTypeLabel(order.serviceType, t, translations?.serviceTypes),
      getStatusLabel(order.status, t, translations?.status),
      userRole !== "manager" ? formatCurrency(order.serviceValue || 0) : "-",
    ]);

    const columns = [
      t("common.id"),
      t("common.client"),
      t("common.technician"),
      t("common.vehicle"),
      t("common.type"),
      t("common.status"),
    ];
    
    if (userRole !== "manager") {
      columns.push(t("common.value"));
    }

    autoTable(doc, {
      head: [columns],
      body: tableData,
      startY: finalY + 15,
      theme: "grid",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }
}

function exportServicesToPDF(doc: jsPDF, data: any[], t: any, userRole: string, locale: string, translations?: { serviceTypes?: Record<string, string>; status?: Record<string, string> }) {
  const columns = [
    t("common.id"),
    t("common.client"),
    t("common.technician"),
    t("common.vehicle"),
    t("common.plate"),
    t("common.chassis"),
    t("common.type"),
    t("common.status"),
    t("common.date"),
  ];

  if (userRole !== "manager") {
    columns.push(t("common.value"));
  }

  const tableData = data.map((order: any) => {
    // Debug: Log the first service type to console
    if (data.indexOf(order) === 0) {
      console.log('[PDF Export] First order serviceType:', {
        raw: order.serviceType,
        type: typeof order.serviceType,
        translated: getServiceTypeLabel(order.serviceType, t)
      });
    }
    
    const row = [
      `#${order.id?.toString().padStart(3, "0")}`,
      order.clientName || "-",
      order.technicianName || "-",
      order.vehicle || "-",
      order.plate || "-",
      order.chassis || "-",
      order.serviceType || "-",
      order.status || "-",
      order.date ? format(new Date(order.date), "dd/MM/yyyy") : "-",
    ];

    if (userRole !== "manager") {
      const value = userRole === "administrator" ? (order.adminValue || order.serviceValue) : order.serviceValue;
      row.push(formatCurrency(value || 0));
    }

    return row;
  });

  autoTable(doc, {
    head: [columns],
    body: tableData,
    startY: 45,
    theme: "grid",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  if (userRole !== "manager") {
    const total = data.reduce((sum, order) => {
      const value = userRole === "administrator" ? (order.adminValue || order.serviceValue) : order.serviceValue;
      return sum + (value || 0);
    }, 0);

    const finalY = (doc as any).lastAutoTable.finalY + 5;
    doc.setFontSize(10);
    doc.setFont(doc.getFont().fontName, "bold");
    doc.text(`${t("common.total")}: ${formatCurrency(total)}`, 14, finalY);
  }
}

function exportTechniciansToPDF(doc: jsPDF, data: any[], t: any) {
  const columns = [
    t("common.technician"),
    t("reports.overview.totalOrders"),
    t("reports.overview.completed"),
    t("reports.overview.totalRevenue"),
  ];

  const tableData = data.map((tech: any) => [
    tech.technicianName || "-",
    tech.totalOrders || 0,
    tech.completedOrders || 0,
    formatCurrency(tech.totalRevenue || 0),
  ]);

  autoTable(doc, {
    head: [columns],
    body: tableData,
    startY: 45,
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [59, 130, 246] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });
}

export async function exportToExcel(options: ExportOptions): Promise<void> {
  const { data, title, filters, userRole = "administrator", t, type = "services", translations } = options;

  if (!data || data.length === 0) {
    throw new Error(t("reports.export.noData"));
  }

  try {
    const workbook = XLSX.utils.book_new();

    if (type === "analytics") {
      exportAnalyticsToExcel(workbook, data, t, userRole, translations);
    } else if (type === "services") {
      exportServicesToExcel(workbook, data, t, userRole, title, translations);
    } else if (type === "technicians") {
      exportTechniciansToExcel(workbook, data, t, title);
    }

    const fileName = `relatorio-${type}-${format(new Date(), "yyyy-MM-dd-HHmm")}.xlsx`;
    
    // Convert Excel to Blob and download using web API
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const excelBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(excelBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }, 100);
  } catch (error) {
    console.error("Error generating Excel:", error);
    throw new Error(t("reports.export.error"));
  }
}

function exportAnalyticsToExcel(workbook: any, data: any, t: any, userRole: string, translations?: { serviceTypes?: Record<string, string>; status?: Record<string, string> }) {
  const summary = data.summary || {};
  
  const summaryData = [
    [t("reports.export.financialSummary")],
    [],
    [t("reports.summary.totalOrders"), summary.totalOrders || 0],
    [t("reports.summary.totalRevenue"), summary.totalRevenue || 0],
    [t("dashboard.averageTicket"), summary.avgOrderValue || 0],
    [t("reports.summary.completionRate"), `${(summary.completionRate || 0).toFixed(1)}%`],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, ws1, t("reports.overview.summary"));

  if (data.orders && data.orders.length > 0) {
    const headers = [
      t("common.id"),
      t("common.client"),
      t("common.technician"),
      t("common.vehicle"),
      t("common.type"),
      t("common.status"),
    ];

    if (userRole !== "manager") {
      headers.push(t("common.value"));
    }

    const ordersData = data.orders.map((order: any) => {
      const row: any = {
        [t("common.id")]: `#${order.id?.toString().padStart(3, "0")}`,
        [t("common.client")]: order.clientName || "-",
        [t("common.technician")]: order.technicianName || "-",
        [t("common.vehicle")]: order.vehicle || "-",
        [t("common.type")]: getServiceTypeLabel(order.serviceType, t, translations?.serviceTypes),
        [t("common.status")]: getStatusLabel(order.status, t, translations?.status),
      };

      if (userRole !== "manager") {
        row[t("common.value")] = order.serviceValue || 0;
      }

      return row;
    });

    const ws2 = XLSX.utils.json_to_sheet(ordersData);
    XLSX.utils.book_append_sheet(workbook, ws2, t("navigation.services"));
  }
}

function exportServicesToExcel(workbook: any, data: any[], t: any, userRole: string, title: string, translations?: { serviceTypes?: Record<string, string>; status?: Record<string, string> }) {
  const headers = [
    t("common.id"),
    t("common.client"),
    t("common.technician"),
    t("common.vehicle"),
    t("common.plate"),
    t("common.chassis"),
    t("common.type"),
    t("common.status"),
    t("common.date"),
  ];

  if (userRole !== "manager") {
    headers.push(t("common.value"));
  }

  const exportData = data.map((order: any) => {
    const row: any = {
      [t("common.id")]: `#${order.id?.toString().padStart(3, "0")}`,
      [t("common.client")]: order.clientName || "-",
      [t("common.technician")]: order.technicianName || "-",
      [t("common.vehicle")]: order.vehicle || "-",
      [t("common.plate")]: order.plate || "-",
      [t("common.chassis")]: order.chassis || "-",
      [t("common.type")]: getServiceTypeLabel(order.serviceType, t, translations?.serviceTypes),
      [t("common.status")]: getStatusLabel(order.status, t, translations?.status),
      [t("common.date")]: order.date ? format(new Date(order.date), "dd/MM/yyyy") : "-",
    };

    if (userRole !== "manager") {
      const value = userRole === "administrator" ? (order.adminValue || order.serviceValue) : order.serviceValue;
      row[t("common.value")] = value || 0;
    }

    return row;
  });

  if (userRole !== "manager") {
    const total = data.reduce((sum, order) => {
      const value = userRole === "administrator" ? (order.adminValue || order.serviceValue) : order.serviceValue;
      return sum + (value || 0);
    }, 0);

    exportData.push({
      [t("common.id")]: "",
      [t("common.client")]: "",
      [t("common.technician")]: "",
      [t("common.vehicle")]: "",
      [t("common.plate")]: "",
      [t("common.chassis")]: "",
      [t("common.type")]: "",
      [t("common.status")]: "",
      [t("common.date")]: t("common.total"),
      [t("common.value")]: total,
    });
  }

  const ws = XLSX.utils.json_to_sheet(exportData);
  
  const colWidths = headers.map(() => ({ wch: 15 }));
  ws["!cols"] = colWidths;

  XLSX.utils.book_append_sheet(workbook, ws, title);
}

function exportTechniciansToExcel(workbook: any, data: any[], t: any, title: string) {
  const exportData = data.map((tech: any) => ({
    [t("common.technician")]: tech.technicianName || "-",
    [t("reports.overview.totalOrders")]: tech.totalOrders || 0,
    [t("reports.overview.completed")]: tech.completedOrders || 0,
    [t("reports.overview.totalRevenue")]: tech.totalRevenue || 0,
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  ws["!cols"] = [{ wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];

  XLSX.utils.book_append_sheet(workbook, ws, title);
}
