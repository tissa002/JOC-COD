import { Order, Automation, StoreSettings } from '../types';

export class WhatsappService {
  async sendMessage(phone: string, message: string, media?: { type: 'image' | 'video' | 'audio', url: string }) {
    const response = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message, media })
    });

    if (!response.ok) throw new Error('Failed to send WhatsApp message');
    return await response.json();
  }

  async sendTemplate(phone: string, templateName: string, components: any[]) {
    const response = await fetch('/api/whatsapp/send-template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, templateName, components })
    });

    if (!response.ok) throw new Error('Failed to send WhatsApp template');
    return await response.json();
  }

  getChatLink(phone: string, message?: string) {
    const cleanPhone = phone.replace(/\D/g, '');
    let url = `https://wa.me/${cleanPhone}`;
    if (message) {
      url += `?text=${encodeURIComponent(message)}`;
    }
    return url;
  }

  async processAutomation(automation: Automation, data: any) {
    if (!automation.active) return;

    console.log(`Processing automation: ${automation.name}`);
    
    for (const action of automation.actions) {
      if (action.type === 'send_whatsapp') {
        let message = action.params.message || '';
        
        // Simple template replacement
        if (data.customerName) message = message.replace('{customerName}', data.customerName);
        if (data.orderNumber) message = message.replace('{orderNumber}', data.orderNumber);
        if (data.totalPrice) message = message.replace('{totalPrice}', data.totalPrice.toString());
        
        await this.sendMessage(data.phone, message);
      }
    }
  }
}

export const whatsappService = new WhatsappService();
