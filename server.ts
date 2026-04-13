import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import fs from 'fs';
import { google } from 'googleapis';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const db = admin.firestore();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  `${process.env.APP_URL}/api/auth/google/callback`
);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Google OAuth Routes
  app.get('/api/auth/google/url', (req, res) => {
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/spreadsheets',
        'https://www.googleapis.com/auth/userinfo.email'
      ],
      prompt: 'consent'
    });
    res.json({ url });
  });

  app.get('/api/auth/google/callback', async (req, res) => {
    const { code } = req.query;
    try {
      const { tokens } = await oauth2Client.getToken(code as string);
      // Store tokens in Firestore for the user
      // In a real multi-user app, we'd use the user's UID from the session
      // For now, we'll store it in a global config or per-user if we have auth
      
      res.send(`
        <html>
          <body>
            <script>
              window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS', tokens: ${JSON.stringify(tokens)} }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Google Auth Error:', error);
      res.status(500).send('Authentication failed');
    }
  });

  // Google Sheets Webhook
  app.post('/api/webhook/google-sheets', async (req, res) => {
    try {
      const { 
        customerName, 
        phone, 
        city, 
        address, 
        productName, 
        price, 
        orderNumber, 
        quantity = 1,
        notes = ''
      } = req.body;

      if (!customerName || !phone || !productName) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // 1. Create Order
      const orderData = {
        orderNumber: orderNumber || `GS-${Date.now()}`,
        customerName,
        phone,
        city,
        address,
        items: [{
          productId: 'gs-import',
          productName,
          quantity: Number(quantity),
          price: Number(price)
        }],
        totalQuantity: Number(quantity),
        totalPrice: Number(price),
        buyingPrice: 0, // Default for import
        status: 'Attendre',
        deliveryType: 'company',
        provider: 'Google Sheets',
        shippingCost: 0,
        source: 'Google Sheets',
        notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const orderRef = await db.collection('orders').add(orderData);

      // 2. Update/Create Customer
      const customersRef = db.collection('customers');
      const customerQuery = await customersRef.where('phone', '==', phone).get();

      const customerData = {
        name: customerName,
        phone,
        city,
        address,
        interestedProductName: productName,
        quantity: Number(quantity),
        price: Number(price),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      if (customerQuery.empty) {
        await customersRef.add({
          ...customerData,
          deliveredCount: 0,
          returnedCount: 0,
          totalSpent: 0,
          reliabilityScore: 100,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else {
        const customerId = customerQuery.docs[0].id;
        await customersRef.doc(customerId).update(customerData);
      }

      res.json({ success: true, orderId: orderRef.id });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Shipping Webhook
  app.post('/api/webhook/shipping', async (req, res) => {
    try {
      const { orderId, trackingNumber, status, notes } = req.body;

      if (!orderId && !trackingNumber) {
        return res.status(400).json({ error: 'Missing orderId or trackingNumber' });
      }

      let query;
      if (orderId) {
        query = db.collection('orders').doc(orderId);
      } else {
        const q = await db.collection('orders').where('trackingNumber', '==', trackingNumber).limit(1).get();
        if (q.empty) return res.status(404).json({ error: 'Order not found' });
        query = q.docs[0].ref;
      }

      await query.update({
        trackingStatus: status,
        status: status, // Optionally map status
        updatedAt: new Date().toISOString()
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Shipping webhook error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // WhatsApp Webhook (Meta API)
  app.get('/api/webhook/whatsapp', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token) {
      if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        console.log('WEBHOOK_VERIFIED');
        res.status(200).send(challenge);
      } else {
        res.sendStatus(403);
      }
    }
  });

  app.post('/api/webhook/whatsapp', async (req, res) => {
    try {
      const body = req.body;

      if (body.object === 'whatsapp_business_account') {
        if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
          const message = body.entry[0].changes[0].value.messages[0];
          const from = message.from; // phone number
          const text = message.text ? message.text.body : '';
          const messageId = message.id;

          console.log(`Received message from ${from}: ${text}`);

          // 1. Find or create chat
          const chatsRef = db.collection('chats');
          const chatQuery = await chatsRef.where('customerPhone', '==', from).limit(1).get();
          
          let chatId;
          if (chatQuery.empty) {
            const newChat = await chatsRef.add({
              customerPhone: from,
              customerName: body.entry[0].changes[0].value.contacts[0].profile.name || from,
              lastMessage: text,
              lastMessageTime: new Date().toISOString(),
              unreadCount: 1,
              status: 'active',
              createdAt: new Date().toISOString()
            });
            chatId = newChat.id;
          } else {
            chatId = chatQuery.docs[0].id;
            await chatsRef.doc(chatId).update({
              lastMessage: text,
              lastMessageTime: new Date().toISOString(),
              unreadCount: admin.firestore.FieldValue.increment(1)
            });
          }

          // 2. Save message
          await db.collection('chatMessages').add({
            chatId,
            text,
            sender: 'customer',
            direction: 'inbound',
            timestamp: new Date().toISOString(),
            status: 'read',
            type: 'text',
            whatsappId: messageId
          });

          // 3. Trigger Automations for 'message_received'
          // (Logic to be implemented in a separate service or here)
        }
        res.sendStatus(200);
      } else {
        res.sendStatus(404);
      }
    } catch (error) {
      console.error('WhatsApp webhook error:', error);
      res.sendStatus(500);
    }
  });

  // Google Sheets Push Sync
  app.post('/api/google-sheets/sync-orders', async (req, res) => {
    const { spreadsheetId, range, orders } = req.body;
    const key = process.env.GOOGLE_SHEETS_KEY;

    if (!key) {
      return res.status(500).json({ error: 'Google Sheets API key not configured' });
    }

    try {
      const auth = new google.auth.GoogleAuth({
        credentials: JSON.parse(key),
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });

      const sheets = google.sheets({ version: 'v4', auth });

      const values = orders.map((o: any) => [
        o.orderNumber,
        o.customerName,
        o.phone,
        o.city,
        o.address,
        o.items.map((i: any) => `${i.productName} (x${i.quantity})`).join(', '),
        o.totalPrice,
        o.status,
        o.createdAt
      ]);

      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: { values },
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Google Sheets sync error:', error);
      res.status(500).json({ error: 'Failed to sync with Google Sheets' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
