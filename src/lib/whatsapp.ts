import { StoreSettings } from '../types';

export const sendWhatsAppMessage = async (
  to: string,
  message: string,
  config: any
) => {
  if (!config || !config.active || !config.accessToken || !config.phoneNumberId) {
    console.warn('WhatsApp not configured or inactive');
    return null;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: to.replace(/\D/g, ''), // Remove non-digits
          type: 'text',
          text: { body: message },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to send WhatsApp message');
    }

    return data;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    throw error;
  }
};

export const sendWhatsAppTemplate = async (
  to: string,
  templateName: string,
  languageCode: string,
  components: any[],
  config: any
) => {
  if (!config || !config.active || !config.accessToken || !config.phoneNumberId) {
    console.warn('WhatsApp not configured or inactive');
    return null;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: to.replace(/\D/g, ''),
          type: 'template',
          template: {
            name: templateName,
            language: { code: languageCode },
            components: components
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to send WhatsApp template');
    }

    return data;
  } catch (error) {
    console.error('Error sending WhatsApp template:', error);
    throw error;
  }
};
