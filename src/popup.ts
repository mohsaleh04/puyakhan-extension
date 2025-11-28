interface OtpPayload {
  type: string;
  otp: string;
  amount?: string | null;
  bank?: string | null;
}

const container = document.querySelector('.container') as HTMLElement;
const ipInput = document.getElementById('ipInput') as HTMLInputElement;
const connectBtn = document.getElementById('connectBtn') as HTMLButtonElement;
const disconnectBtn = document.getElementById('disconnectBtn') as HTMLButtonElement;
const statusText = document.getElementById('statusText') as HTMLDivElement;

// === Load Pupop ===
document.addEventListener('DOMContentLoaded', () => {
  // ip checking
  chrome.storage.local.get(['mobileIp', 'isConnected', 'lastOtp'], (result) => {
    if (result.mobileIp) {
      ipInput.value = result.mobileIp as string;
    }
    updateUiState(result.isConnected as boolean);

    // show otp if available
    if (result.lastOtp) {
      showOtpInUi(result.lastOtp as OtpPayload);
    }
  });
});

// === Listen to receiving messages otp ===
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'OTP_RECEIVED') {
    showOtpInUi(message.payload);
  }
});


// === توابع و رویدادها ===

connectBtn.addEventListener('click', () => {
  const ip = ipInput.value.trim();
  if (!ip) return;
  chrome.storage.local.set({ mobileIp: ip });
  chrome.runtime.sendMessage({ action: 'CONNECT', ip: ip });
  statusText.innerText = "در حال ارسال درخواست...";
  // برای تجربه کاربری بهتر، سریعاً وضعیت را متصل نشان می‌دهیم
  setTimeout(() => updateUiState(true), 500); 
});

disconnectBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'DISCONNECT' });
  updateUiState(false);
});

function updateUiState(isConnected: boolean) {
  if (isConnected) {
    connectBtn.style.display = 'none';
    disconnectBtn.style.display = 'block';
    ipInput.disabled = true;
    statusText.innerText = "وضعیت: متصل به شبکه داخلی";
    statusText.style.color = "green";
  } else {
    connectBtn.style.display = 'block';
    disconnectBtn.style.display = 'none';
    ipInput.disabled = false;
    statusText.innerText = "وضعیت: قطع";
    statusText.style.color = "#666";
  }
}

function showOtpInUi(data: OtpPayload) {
  // پاک کردن محتوای قبلی و نمایش دیزاین جدید
  container.innerHTML = `
    <div style="text-align: center; animation: fadeIn 0.3s ease-in;">
      <h3 style="color: #28a745; margin: 0 0 10px 0;">رمز پویا دریافت شد!</h3>
      
      <div style="background: #e8f5e9; border: 1px solid #c8e6c9; padding: 15px; border-radius: 12px; margin-bottom: 15px;">
        <div style="font-size: 28px; font-weight: 800; letter-spacing: 4px; color: #1b5e20; font-family: monospace;">${data.otp}</div>
        
        ${data.amount ? `<div style="font-size: 14px; color: #388e3c; margin-top: 8px; border-top: 1px dashed #a5d6a7; padding-top: 5px;">مبلغ: <b>${data.amount}</b></div>` : ''}
        
        ${data.bank ? `<div style="font-size: 12px; color: #666; margin-top: 4px;">بانک: ${data.bank}</div>` : ''}
      </div>

      <button id="copyBtn" style="width: 100%; background: #007bff; color: white; padding: 12px; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 14px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        کپی کردن کد
      </button>
      
      <button id="clearBtn" style="width: 100%; background: transparent; color: #666; padding: 10px; border: none; margin-top: 5px; cursor: pointer; font-size: 12px;">
        پاک کردن و بازگشت
      </button>
    </div>
  `;

  // لاجیک دکمه کپی
  document.getElementById('copyBtn')?.addEventListener('click', () => {
    navigator.clipboard.writeText(data.otp).then(() => {
      const btn = document.getElementById('copyBtn') as HTMLButtonElement;
      const originalText = btn.innerText;
      btn.innerText = "✓ کپی شد";
      btn.style.backgroundColor = "#28a745";
      
      setTimeout(() => {
         btn.innerText = originalText;
         btn.style.backgroundColor = "#007bff";
      }, 1500);
    });
  });

  // لاجیک دکمه بازگشت (پاک کردن OTP از حافظه)
  document.getElementById('clearBtn')?.addEventListener('click', () => {
    // حذف OTP از حافظه تا دفعه بعد که پاپ‌آپ باز می‌شود دوباره نشان ندهد
    chrome.storage.local.remove('lastOtp', () => {
        window.location.reload(); // ریلود صفحه برای برگشت به حالت اول
    });
  });
}