import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order, StoreSettings } from '../types';
import { toDate } from './utils';

export const generateInvoicePDF = (order: Order, settings: StoreSettings | null) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const isRtl = settings?.language === 'ar';
  const primaryColor: [number, number, number] = [37, 99, 235]; // blue-600
  const secondaryColor: [number, number, number] = [100, 116, 139]; // slate-500
  const textColor: [number, number, number] = [30, 41, 59]; // slate-800

  // Helper for text alignment
  const alignRight = (text: string, y: number, xOffset: number = 190) => {
    doc.text(text, xOffset, y, { align: 'right' });
  };

  // Header Background
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 210, 50, 'F');
  
  // Store Logo/Name
  if (settings?.logo && settings.logo.startsWith('http')) {
    try {
      // Note: Adding images from URLs in jsPDF can be tricky due to CORS
      // For now, we'll stick to text or assume the user provides a valid base64 if they want
    } catch (e) {
      console.error("Error adding logo to PDF", e);
    }
  }
  
  doc.setFontSize(24);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(settings?.name || 'JOC COD STORE', 20, 25);
  
  doc.setFontSize(10);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont('helvetica', 'normal');
  const storeInfo = [
    settings?.address,
    settings?.phone,
    settings?.email,
    settings?.website
  ].filter(Boolean);
  
  storeInfo.forEach((info, index) => {
    doc.text(info!, 20, 32 + (index * 4));
  });

  // Invoice Label
  doc.setFontSize(20);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  alignRight(isRtl ? 'فاتورة' : 'INVOICE', 25);
  
  doc.setFontSize(10);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  alignRight(`${isRtl ? 'رقم:' : 'No:'} ${order.orderNumber}`, 32);
  alignRight(`${isRtl ? 'التاريخ:' : 'Date:'} ${toDate(order.createdAt || order.date).toLocaleDateString()}`, 37);

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(20, 60, 190, 60);

  // Customer Info
  doc.setFontSize(12);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(isRtl ? 'إلى:' : 'BILL TO:', 20, 75);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(order.customerName, 20, 82);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(order.phone, 20, 88);
  doc.text(`${order.city}, ${order.address}`, 20, 94);

  // Shipping Info
  doc.setFontSize(12);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont('helvetica', 'bold');
  alignRight(isRtl ? 'الشحن:' : 'SHIPPING:', 190);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  alignRight(`${isRtl ? 'المدينة:' : 'City:'} ${order.city}`, 190);
  alignRight(`${isRtl ? 'المزود:' : 'Provider:'} ${order.provider || '-'}`, 190);

  // Table
  const tableData = order.items.map(item => [
    item.productName,
    item.quantity.toString(),
    `${item.price} MAD`,
    `${item.price * item.quantity} MAD`
  ]);

  autoTable(doc, {
    startY: 110,
    head: [[
      isRtl ? 'المنتج' : 'PRODUCT',
      isRtl ? 'الكمية' : 'QTY',
      isRtl ? 'السعر' : 'PRICE',
      isRtl ? 'المجموع' : 'TOTAL'
    ]],
    body: tableData,
    headStyles: { 
      fillColor: primaryColor, 
      textColor: [255, 255, 255], 
      fontStyle: 'bold',
      halign: isRtl ? 'right' : 'left'
    },
    bodyStyles: {
      halign: isRtl ? 'right' : 'left'
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 20, right: 20 },
    theme: 'striped'
  });

  // Totals
  const finalY = (doc as any).lastAutoTable.finalY + 15;
  
  doc.setFontSize(11);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  alignRight(isRtl ? 'المجموع الفرعي:' : 'Subtotal:', 150);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  alignRight(`${order.totalPrice} MAD`, 190);
  
  doc.setFontSize(11);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  alignRight(isRtl ? 'تكلفة الشحن:' : 'Shipping:', finalY + 7, 150);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  alignRight(`${order.shippingCost || 0} MAD`, 190, finalY + 7);

  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setLineWidth(0.5);
  doc.line(130, finalY + 12, 190, finalY + 12);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  alignRight(isRtl ? 'الإجمالي:' : 'TOTAL:', finalY + 20, 150);
  alignRight(`${order.totalPrice + (order.shippingCost || 0)} MAD`, 190, finalY + 20);

  // Footer
  doc.setFontSize(10);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.setFont('helvetica', 'normal');
  doc.text(isRtl ? 'شكراً لتعاملكم معنا!' : 'Thank you for your business!', 105, 280, { align: 'center' });
  
  doc.setFontSize(8);
  doc.text(`${settings?.name || 'JOC COD'} - ${new Date().getFullYear()}`, 105, 285, { align: 'center' });

  doc.save(`Invoice_${order.orderNumber}.pdf`);
};
