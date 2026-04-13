import { Order } from '../types';
import { ordersService } from './ordersService';

export class GoogleSheetsService {
  async connect() {
    const response = await fetch('/api/auth/google/url');
    const { url } = await response.json();
    
    return new Promise((resolve, reject) => {
      const authWindow = window.open(url, 'google_auth', 'width=600,height=700');
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
          window.removeEventListener('message', handleMessage);
          localStorage.setItem('google_tokens', JSON.stringify(event.data.tokens));
          resolve(event.data.tokens);
        }
      };
      
      window.addEventListener('message', handleMessage);
    });
  }

  async importOrders(spreadsheetId: string, range: string) {
    const tokens = localStorage.getItem('google_tokens');
    if (!tokens) throw new Error('Not connected to Google Sheets');

    const response = await fetch('/api/google-sheets/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spreadsheetId, range, tokens: JSON.parse(tokens) })
    });

    if (!response.ok) throw new Error('Failed to import orders');
    
    const { orders } = await response.json();
    for (const order of orders) {
      await ordersService.add(order);
    }
    return orders;
  }

  async exportOrders(spreadsheetId: string, range: string, orders: Order[]) {
    const tokens = localStorage.getItem('google_tokens');
    if (!tokens) throw new Error('Not connected to Google Sheets');

    const response = await fetch('/api/google-sheets/sync-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        spreadsheetId, 
        range, 
        orders,
        tokens: JSON.parse(tokens)
      })
    });

    if (!response.ok) throw new Error('Failed to export orders');
    return await response.json();
  }
}

export const googleSheetsService = new GoogleSheetsService();
