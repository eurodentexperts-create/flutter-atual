import jsPDF from 'jspdf';
import { Budget, Client, CompanySettings } from '@shared/schema';

type TranslationFunction = (key: string, options?: any) => string;

export class BudgetPDFGenerator {
  private doc: jsPDF;
  private pageWidth: number;
  private pageHeight: number;
  private margin: number = 20;
  private t: TranslationFunction;
  private companySettings?: CompanySettings;

  constructor(translationFunction: TranslationFunction, companySettings?: CompanySettings) {
    this.doc = new jsPDF('p', 'mm', 'a4');
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.t = translationFunction;
    this.companySettings = companySettings;
  }

  private async loadImageAsBase64(url: string): Promise<string> {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('[PDF] Failed to load image from URL:', error);
      throw error;
    }
  }

  private drawHeader() {
    // Cabeçalho compacto - altura reduzida pela metade
    this.doc.setFillColor(25, 35, 55); // Azul escuro principal
    this.doc.rect(0, 0, this.pageWidth, 16, 'F');
    
    this.doc.setFillColor(30, 45, 70); // Azul escuro mais claro
    this.doc.rect(0, 14, this.pageWidth, 2, 'F');
    
    // Nome da empresa - dinâmico de company_settings ou fallback para EURO DENT
    const companyName = this.companySettings?.tradeName || this.companySettings?.companyName || 'EURO DENT';
    const companySubtitle = this.companySettings?.tradeName && this.companySettings?.companyName 
      ? '' // Não mostrar subtítulo se temos tradeName
      : 'EXPERTS';
    
    this.doc.setFontSize(14);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(255, 255, 255); // Branco para contraste
    this.doc.text(companyName, this.margin, 10);
    
    // Subtítulo (se existir)
    if (companySubtitle) {
      this.doc.setFontSize(7);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(200, 210, 230); // Azul claro suave
      this.doc.text(companySubtitle, this.margin + 45, 10);
    }
    
    // Linha decorativa dourada (mais fina)
    this.doc.setDrawColor(255, 193, 7); // Dourado elegante
    this.doc.setLineWidth(1.5);
    this.doc.line(this.margin, 12, this.pageWidth - this.margin, 12);
    
    // Resetar cores para o restante do documento
    this.doc.setTextColor(0, 0, 0);
    this.doc.setDrawColor(0, 0, 0);
  }

  private drawClientAndVehicleInfo(budget: Budget & { client: Client }) {
    const startY = 22; // Ajustado para compensar cabeçalho menor
    
    // Container com fundo elegante
    this.doc.setFillColor(248, 250, 252); // Fundo cinza muito claro
    this.doc.setDrawColor(230, 235, 245); // Borda sutil
    this.doc.setLineWidth(0.5);
    this.doc.roundedRect(this.margin, startY - 2, this.pageWidth - 2 * this.margin, 20, 2, 2, 'FD');
    
    // Configurações de texto
    this.doc.setTextColor(55, 65, 85); // Cinza escuro moderno
    this.doc.setFontSize(9);
    
    // Layout em grid 2x3
    const colWidth = (this.pageWidth - 2 * this.margin - 10) / 2;
    const leftCol = this.margin + 5;
    const rightCol = this.margin + colWidth + 10;
    
    // Primeira linha
    const firstLineY = startY + 5;
    
    // CLIENTE (esquerda)
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(25, 35, 55); // Azul escuro elegante
    this.doc.text(`${this.t('budgets.client').toUpperCase()}:`, leftCol, firstLineY);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(75, 85, 105);
    this.doc.text(budget.client.name, leftCol + 25, firstLineY);
    
    // DATA (direita)
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(25, 35, 55);
    this.doc.text(`${this.t('budgets.date').toUpperCase()}:`, rightCol, firstLineY);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(75, 85, 105);
    const date = new Date(budget.createdAt).toLocaleDateString('pt-BR');
    this.doc.text(date, rightCol + 18, firstLineY);
    
    // Segunda linha
    const secondLineY = startY + 11;
    
    // VEÍCULO (esquerda)
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(25, 35, 55);
    this.doc.text(`${this.t('budgets.vehicle').toUpperCase()}:`, leftCol, secondLineY);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(75, 85, 105);
    this.doc.text(budget.vehicle || this.t('budgets.pdf.notInformed'), leftCol + 25, secondLineY);
    
    // PLACA (direita)
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(25, 35, 55);
    this.doc.text(`${this.t('budgets.plate').toUpperCase()}:`, rightCol, secondLineY);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(75, 85, 105);
    // Ajustado espaçamento para acomodar texto alemão "KENNZEICHEN:"
    const plateValueX = rightCol + (this.t('budgets.plate').length > 5 ? 30 : 18);
    // Manter alinhamento vertical com o label
    this.doc.text(budget.plate || this.t('budgets.pdf.notInformed'), plateValueX, secondLineY);
    
    // Terceira linha (apenas se houver chassi)
    if (budget.chassis) {
      const thirdLineY = startY + 17;
      this.doc.setFont('helvetica', 'bold');
      this.doc.setTextColor(25, 35, 55);
      this.doc.text(`${this.t('budgets.pdf.chassisNumber').toUpperCase()}:`, leftCol, thirdLineY);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(75, 85, 105);
      this.doc.text(budget.chassis, leftCol + 45, thirdLineY);
    }
  }

  private async drawVehicleDamageGrid(budget: Budget & { client: Client }) {
    const startY = 48; // Movido para baixo para evitar sobreposição
    
    // Cabeçalho da seção mais compacto
    this.doc.setFillColor(25, 35, 55); // Azul escuro principal
    this.doc.roundedRect(this.margin, startY - 3, this.pageWidth - 2 * this.margin, 7, 2, 2, 'F');
    
    // Detalhe dourado no cabeçalho (mais fino)
    this.doc.setFillColor(255, 193, 7);
    this.doc.roundedRect(this.margin, startY - 3, this.pageWidth - 2 * this.margin, 1.5, 2, 2, 'F');
    
    this.doc.setFontSize(9);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(255, 255, 255);
    this.doc.text(this.t('budgets.form.vehicleDamageTitle').toUpperCase(), this.margin + 3, startY + 1);
    
    // Grid data das peças do veículo com traduções
    const vehiclePartsKeys = [
      ["pLamaE", "capo", "pLamaD"],
      ["colunaE", "teto", "colunaD"],
      ["pDiantE", "", "pDiantD"],
      ["pTrasE", "pMalasS", "pTrasD"],
      ["lateralE", "pMalasI", "lateralD"]
    ];
    
    const vehicleParts = vehiclePartsKeys.map(row => 
      row.map(partKey => partKey ? this.t(`budgets.vehicleParts.${partKey}`) : "")
    );

    const damageTypes = [
      { value: 20, label: "20", color: [70, 130, 180] },   // SteelBlue
      { value: 30, label: "30", color: [255, 140, 0] },    // DarkOrange
      { value: 40, label: "40", color: [220, 20, 60] }     // Crimson
    ];

    const specialMaterials = [
      { key: "A", label: `${this.t('budgets.form.aluminum')} (+25%)` },
      { key: "K", label: `${this.t('budgets.form.glue')} (+30%)` },
      { key: "P", label: this.t('budgets.form.paint') }
    ];

    // Parse dados de danos do veículo
    let vehicleDamageData: any = {};
    try {
      if (budget.vehicleDamage) {
        vehicleDamageData = JSON.parse(budget.vehicleDamage);
      }
    } catch (error) {
      // Error handling: failed to parse vehicle damage data
    }

    const gridStartY = startY + 4;
    const cellWidth = (this.pageWidth - 2 * this.margin) / 3;
    const cellHeight = 44; // Aumentado para dar mais espaço

    // Desenhar grid
    for (let rowIndex = 0; rowIndex < vehicleParts.length; rowIndex++) {
      const row = vehicleParts[rowIndex];
      for (let colIndex = 0; colIndex < row.length; colIndex++) {
        const part = row[colIndex];
        const x = this.margin + colIndex * cellWidth;
        const y = gridStartY + rowIndex * cellHeight;
        const partKey = `part_${rowIndex}_${colIndex}`;
        const partData = vehicleDamageData[partKey] || {};

        if (!part) {
          // Célula central - área de imagem com design elegante
          this.doc.setDrawColor(220, 225, 235);
          this.doc.setLineWidth(0.5);
          this.doc.setFillColor(252, 253, 255);
          this.doc.roundedRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4, 5, 5, 'FD');
          
          // Borda interna com gradiente simulado
          this.doc.setDrawColor(240, 245, 255);
          this.doc.setLineWidth(1);
          this.doc.roundedRect(x + 3, y + 3, cellWidth - 6, cellHeight - 6, 4, 4, 'D');
          
          // Tentar adicionar a imagem do veículo se disponível
          if (budget.vehicleImage) {
            try {
              console.log('[PDF] Processing vehicle image:', budget.vehicleImage.substring(0, 50));
              
              let imageData = budget.vehicleImage;
              
              // Se for URL do Cloudinary, converter para base64
              if (budget.vehicleImage.startsWith('http://') || budget.vehicleImage.startsWith('https://')) {
                console.log('[PDF] Loading image from URL...');
                imageData = await this.loadImageAsBase64(budget.vehicleImage);
                console.log('[PDF] Image loaded successfully');
              }
              
              this.doc.addImage(
                imageData, 
                'JPEG', 
                x + 3, 
                y + 3, 
                cellWidth - 6, 
                cellHeight - 6,
                undefined,
                'MEDIUM'
              );
              console.log('[PDF] Vehicle image added to PDF successfully');
            } catch (error) {
              // Error handling: failed to add vehicle image to PDF
              console.error('[PDF] Failed to add vehicle image to PDF:', error);
              // Ícone de carro estilizado
              this.doc.setFontSize(10);
              this.doc.setTextColor(150, 150, 150);
              this.doc.text('🚗', x + cellWidth/2, y + cellHeight/2, { align: 'center' });
            }
          } else {
            console.log('[PDF] No vehicle image found in budget');
            this.doc.setFontSize(8);
            this.doc.setTextColor(150, 150, 150);
            this.doc.text('VEÍCULO', x + cellWidth/2, y + cellHeight/2, { align: 'center' });
          }
        } else {
          // Célula com peça do veículo - design elegante moderno
          this.doc.setDrawColor(210, 215, 225);
          this.doc.setLineWidth(0.3);
          this.doc.setFillColor(255, 255, 255);
          this.doc.roundedRect(x + 1, y + 1, cellWidth - 2, cellHeight - 2, 4, 4, 'FD');

          // Cabeçalho da peça com gradiente suave
          this.doc.setFillColor(248, 250, 252);
          this.doc.roundedRect(x + 1, y + 1, cellWidth - 2, 12, 4, 4, 'F');
          
          // Linha decorativa no cabeçalho
          this.doc.setDrawColor(25, 35, 55);
          this.doc.setLineWidth(1.5);
          this.doc.line(x + 3, y + 9, x + cellWidth - 3, y + 9);
          
          // Nome da peça com tipografia elegante
          this.doc.setFontSize(7.5);
          this.doc.setFont('helvetica', 'bold');
          this.doc.setTextColor(25, 35, 55);
          this.doc.text(part, x + 4, y + 7);

          // Campos de danos com design moderno
          damageTypes.forEach((damage, damageIndex) => {
            const inputY = y + 16 + damageIndex * 7; // Reduzido espaçamento entre campos
            const value = partData[damage.value.toString()] || 0;
            
            // Indicador colorido para tipo de dano
            this.doc.setFillColor(damage.color[0], damage.color[1], damage.color[2]);
            this.doc.circle(x + 5, inputY - 1, 1.5, 'F');
            
            // Label do dano
            this.doc.setTextColor(70, 75, 85);
            this.doc.setFontSize(6.5);
            this.doc.setFont('helvetica', 'normal');
            this.doc.text(`${damage.label}mm:`, x + 9, inputY);
            
            // Campo de valor posicionado à direita
            const inputXPos = x + cellWidth - 22; // Posicionado à direita
            if (value > 0) {
              // Fundo destacado para valores preenchidos
              this.doc.setFillColor(240, 248, 255);
              this.doc.setDrawColor(damage.color[0], damage.color[1], damage.color[2]);
              this.doc.setLineWidth(0.8);
              this.doc.roundedRect(inputXPos, inputY - 3, 18, 6, 2, 2, 'FD');
              
              this.doc.setTextColor(25, 35, 55);
              this.doc.setFont('helvetica', 'bold');
              this.doc.setFontSize(7);
            } else {
              // Fundo sutil para valores vazios
              this.doc.setFillColor(250, 250, 250);
              this.doc.setDrawColor(220, 220, 220);
              this.doc.setLineWidth(0.3);
              this.doc.roundedRect(inputXPos, inputY - 3, 18, 6, 2, 2, 'FD');
              
              this.doc.setTextColor(160, 160, 160);
              this.doc.setFont('helvetica', 'normal');
              this.doc.setFontSize(6);
            }
            this.doc.text(value.toString(), inputXPos + 2, inputY + 1);
          });

          // Materiais especiais distribuídos: A à esquerda, K centralizado, P à direita
          specialMaterials.forEach((material, index) => {
            let materialX;
            if (index === 0) { // A - à esquerda
              materialX = x + 4;
            } else if (index === 1) { // K - centralizado
              materialX = x + (cellWidth / 2) - 5;
            } else { // P - à direita
              materialX = x + cellWidth - 14;
            }
            const materialY = y + cellHeight - 7; // Posicionado na parte inferior da célula
            const isSelected = partData.materials && partData.materials[material.key];
            
            if (isSelected) {
              // Badge ativo com estilo premium
              this.doc.setFillColor(255, 193, 7); // Dourado elegante
              this.doc.roundedRect(materialX - 1, materialY - 4, 10, 7, 2, 2, 'F');
              
              // Sombra sutil
              this.doc.setFillColor(240, 180, 0);
              this.doc.roundedRect(materialX - 0.5, materialY - 3.5, 9, 6, 2, 2, 'F');
              
              // Texto do badge
              this.doc.setTextColor(25, 35, 55);
              this.doc.setFont('helvetica', 'bold');
              this.doc.setFontSize(6);
              this.doc.text(material.key, materialX + 2.5, materialY);
            } else {
              // Badge inativo elegante
              this.doc.setDrawColor(220, 225, 235);
              this.doc.setLineWidth(0.5);
              this.doc.setFillColor(248, 250, 252);
              this.doc.roundedRect(materialX - 1, materialY - 4, 10, 7, 2, 2, 'FD');
              
              this.doc.setTextColor(160, 170, 185);
              this.doc.setFont('helvetica', 'normal');
              this.doc.setFontSize(5.5);
              this.doc.text(material.key, materialX + 2.5, materialY);
            }
          });
        }
      }
    }

    // Legenda dos materiais especiais com design premium
    const legendY = gridStartY + vehicleParts.length * cellHeight + 8;
    
    // Container elegante da legenda
    this.doc.setFillColor(252, 253, 255);
    this.doc.setDrawColor(220, 225, 235);
    this.doc.setLineWidth(0.5);
    this.doc.roundedRect(this.margin, legendY - 5, this.pageWidth - 2 * this.margin, 18, 4, 4, 'FD');
    
    // Cabeçalho da legenda com linha dourada
    this.doc.setDrawColor(255, 193, 7);
    this.doc.setLineWidth(2);
    this.doc.line(this.margin + 5, legendY - 2, this.pageWidth - this.margin - 5, legendY - 2);
    
    // Título da seção
    this.doc.setFontSize(9);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(25, 35, 55);
    this.doc.text(this.t('budgets.form.specialMaterials').toUpperCase(), this.margin + 5, legendY + 2);
    
    // Layout horizontal dos materiais com design premium
    const materialLabels = [
      { key: 'A', labelKey: 'aluminum', percentage: '(+25%)' },
      { key: 'K', labelKey: 'glue', percentage: '(+30%)' },
      { key: 'P', labelKey: 'paint', percentage: '' }
    ];
    
    let currentX = this.margin + 5;
    const itemSpacing = 58;
    
    materialLabels.forEach((material, index) => {
      const legendItemY = legendY + 8;
      
      // Badge premium da legenda
      this.doc.setFillColor(255, 193, 7);
      this.doc.roundedRect(currentX, legendItemY - 3, 8, 6, 2, 2, 'F');
      
      // Sombra sutil do badge
      this.doc.setFillColor(240, 180, 0);
      this.doc.roundedRect(currentX + 0.5, legendItemY - 2.5, 7, 5, 2, 2, 'F');
      
      // Letra do material
      this.doc.setTextColor(25, 35, 55);
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(6.5);
      this.doc.text(material.key, currentX + 2.5, legendItemY);
      
      // Descrição do material
      this.doc.setTextColor(55, 65, 85);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(7.5);
      this.doc.text(`= ${this.t(`budgets.form.${material.labelKey}`)} ${material.percentage}`, currentX + 11, legendItemY);
      
      currentX += itemSpacing;
    });
    
    // Resetar configurações
    this.doc.setTextColor(0, 0, 0);
    this.doc.setDrawColor(0, 0, 0);
    this.doc.setLineWidth(1);
  }

  async generateBudgetPDF(budget: Budget & { client: Client }): Promise<jsPDF> {
    // Desenhar cabeçalho
    this.drawHeader();
    
    // Desenhar informações do cliente e veículo
    this.drawClientAndVehicleInfo(budget);
    
    // Desenhar grid de danos do veículo
    await this.drawVehicleDamageGrid(budget);
    
    return this.doc;
  }

  async downloadPDF(budget: Budget & { client: Client }, filename?: string): Promise<boolean> {
    const pdf = await this.generateBudgetPDF(budget);
    const defaultFilename = `orcamento_${budget.client.name.replace(/\s+/g, '_')}_${budget.id}.pdf`;
    const fileName = filename || defaultFilename;
    
    // Web-only download: use jsPDF's save method
    pdf.save(fileName);
    return true;
  }
}