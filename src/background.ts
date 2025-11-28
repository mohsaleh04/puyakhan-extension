interface OtpPayload {
  type: string;
  otp: string;
  amount?: string | null;
  bank?: string | null;
}

let socket: WebSocket | null = null;
let keepAliveInterval: any;

const connectionPort: number = 8080

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Received message:', message);
  if (message.action === 'CONNECT') {
    const ip = message.ip;
    connectToMobile(ip);
    sendResponse({ status: 'connecting' });
  } else if (message.action === 'DISCONNECT') {
    disconnect();
    sendResponse({ status: 'disconnected' });
  }
});

function connectToMobile(ip: string) {
  if (socket) {
    socket.close();
  }

  const wsUrl = `ws://${ip}/otp`;
  console.log(`Connecting to ${wsUrl}...`);

  socket = new WebSocket(wsUrl);

  socket.onopen = () => {
    console.log('WebSocket Connected');
    chrome.storage.local.set({ isConnected: true });
    
    chrome.notifications.create({
      type: 'basic',
      iconUrl: '/icon.png',
      title: 'اتصال برقرار شد',
      message: 'اکنون پیامک‌های OTP روی سیستم نمایش داده می‌شوند.'
    });

    keepAliveInterval = setInterval(() => {
      console.log('Keep-alive ping'); 
    }, 20000);
  };

  socket.onmessage = (event) => {
    try {
      const data: OtpPayload = JSON.parse(event.data);
      console.log('Received OTP:', data);
      handleOtpReceived(data);
    } catch (e) {
      console.error('Error parsing JSON:', e);
    }
  };

  socket.onclose = () => {
    console.log('WebSocket Disconnected');
    chrome.storage.local.set({ isConnected: false });
    if (keepAliveInterval) clearInterval(keepAliveInterval);
    socket = null;
  };

  socket.onerror = (error) => {
    console.error('WebSocket Error:', error);
    chrome.storage.local.set({ isConnected: false });
  };
}

function disconnect() {
  if (socket) {
    socket.close();
  }
}

function handleOtpReceived(data: OtpPayload) {
  let message = `کد: ${data.otp}`;
  if (data.amount) message += `\nمبلغ: ${data.amount} ریال`;
  if (data.bank) message += `\nبانک: ${data.bank}`;

  chrome.storage.local.set({ lastOtp: data }, () => {
     console.log("OTP saved to storage");
  });

  chrome.runtime.sendMessage({ action: 'OTP_RECEIVED', payload: data })
    .catch(() => { });

  chrome.notifications.create('otp-notification', {
    type: 'basic',
    iconUrl: '/icon.png',
    title: 'رمز پویا دریافت شد',
    message: message,
    priority: 2,
  });
}
