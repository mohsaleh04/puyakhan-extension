const ipInput = document.getElementById('ipInput') as HTMLInputElement;
const connectBtn = document.getElementById('connectBtn') as HTMLButtonElement;
const disconnectBtn = document.getElementById('disconnectBtn') as HTMLButtonElement;
const statusText = document.getElementById('statusText') as HTMLDivElement;

// بارگذاری تنظیمات ذخیره شده
chrome.storage.local.get(['mobileIp', 'isConnected'], (result) => {
  const mobileIp = typeof result.mobileIp === 'string' ? result.mobileIp : '';
  if (mobileIp) {
    ipInput.value = mobileIp;
  }
  updateUiState(!!result.isConnected);
});

connectBtn.addEventListener('click', () => {
  const ip = ipInput.value.trim();
  if (!ip) return;

  // ذخیره IP برای دفعات بعد
  chrome.storage.local.set({ mobileIp: ip });

  // ارسال پیام به Background برای شروع اتصال
  chrome.runtime.sendMessage({ action: 'CONNECT', ip: ip }, () => {
    statusText.innerText = "در حال تلاش برای اتصال...";
  });
  
  // فرض میکنیم اتصال برقرار شده (وضعیت واقعی را background باید ست کند)
  // اما برای تجربه کاربری سریع:
  updateUiState(true);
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