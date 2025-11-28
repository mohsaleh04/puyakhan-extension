interface OtpPayload {
  type: string;
  otp: string;
  amount?: string | null;
  bank?: string | null;
}

let socket: WebSocket | null = null;
let keepAliveInterval: any;

const connectionPort: number = 8080

// گوش دادن به پیام‌هایی که از سمت Popup می‌آید (برای شروع اتصال)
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

  // اتصال به سرور اندروید
  const wsUrl = `ws://${ip}:${connectionPort}/otp`;
  console.log(`Connecting to ${wsUrl}...`);

  socket = new WebSocket(wsUrl);

  socket.onopen = () => {
    console.log('WebSocket Connected');
    chrome.storage.local.set({ isConnected: true });
    
    // ارسال نوتیفیکیشن اتصال موفق
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icon.png', // حتما یک آیکون در پوشه پروژه بگذارید
      title: 'اتصال برقرار شد',
      message: 'اکنون پیامک‌های OTP روی سیستم نمایش داده می‌شوند.'
    });

    // جلوگیری از خوابیدن سرویس ورکر (Keep-Alive ساده)
    keepAliveInterval = setInterval(() => {
      // فقط یک لاگ ساده برای زنده نگه داشتن پروسه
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
  // ساخت متن نوتیفیکیشن
  let message = `کد: ${data.otp}`;
  if (data.amount) message += `\nمبلغ: ${data.amount} ریال`;
  if (data.bank) message += `\nبانک: ${data.bank}`;

  // 1. نمایش نوتیفیکیشن سیستم
  chrome.notifications.create('otp-notification', {
    type: 'basic',
    iconUrl: 'icon.png',
    title: 'رمز پویا دریافت شد',
    message: message,
    priority: 2,
    buttons: [{ title: 'کپی کردن کد' }]
  });

  // هندل کردن کلیک روی دکمه "کپی" در نوتیفیکیشن
  chrome.notifications.onButtonClicked.addListener((notifId, btnIdx) => {
    if (notifId === 'otp-notification' && btnIdx === 0) {
      // کپی کردن در کلیپ‌بورد کمی پیچیده است چون در Service Worker دسترسی مستقیم نداریم.
      // اما می‌توانیم کد را در استوریج ذخیره کنیم یا صرفا به کاربر نشان دهیم.
      // راه حل مدرن برای کپی در سرویس ورکر هنوز محدود است، اما نمایش کد کافیست.
      console.log("User clicked copy");
    }
  });

    
}
