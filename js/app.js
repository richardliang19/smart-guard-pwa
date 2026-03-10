// ===== 主程式 =====

// --- 初始化 ---
document.addEventListener('DOMContentLoaded', function() {
  // 讀取上次儲存的位置
  var saved = loadSavedLocation();
  if (saved.lat && saved.lng) {
    lastLatitude     = saved.lat;
    lastLongitude    = saved.lng;
    lastLocationTime = saved.time;
    initMap(saved.lat, saved.lng);
    updateLocationDisplay(saved.lat, saved.lng, saved.time, false);
  } else {
    initMap(null, null);
  }

  // 註冊 Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(function(e) {
      console.warn('SW register failed:', e);
    });
  }
});

// --- BLE 事件 ---
function onConnected() {
  updateConnectionStatus('connected');
  startLocationTracking();
}

function handleDisconnect() {
  stopLocationTracking();
  rssiMonitoringActive = false;
  lowSignalCount = 0;
  dialogShowing  = false;
  hideAlarmDialog();
  updateConnectionStatus('error');
  updateDeviceStatus('unknown');
  updateRSSI(null);

  // 顯示最後已知位置（紅色警告）
  if (lastLatitude && lastLongitude) {
    updateLocationDisplay(lastLatitude, lastLongitude, lastLocationTime, true);
  }
}

function onConnectError(error) {
  alert('連線失敗：' + error.message);
  updateConnectionStatus('disconnected');
}

// --- BLE 訊息處理 ---
function processMessage(msg) {
  console.log('Received:', msg);

  if (msg.startsWith('RSSI:')) {
    // 格式："RSSI:-65"（ESP32 每秒回報一次連線 RSSI）
    currentRSSI = parseInt(msg.split(':')[1], 10);
    updateRSSI(currentRSSI);
    checkRSSIAlarm(currentRSSI);

  } else if (msg.startsWith('BATTERY:')) {
    // 格式："BATTERY:75:3.92"
    var parts = msg.split(':');
    batteryPercent = parseInt(parts[1], 10);
    batteryVoltage = parts[2] || null;
    updateBattery(batteryPercent, batteryVoltage);

  } else if (msg === 'OPEN') {
    updateDeviceStatus('OPEN');
    rssiMonitoringActive = true; // 開始監測距離

  } else if (msg === 'CLOSE') {
    updateDeviceStatus('CLOSE');
    rssiMonitoringActive = false; // 停止監測
    lowSignalCount = 0;
    dialogShowing  = false;
    hideAlarmDialog();
    sendCommand('RESET'); // 自動靜音蜂鳴器
  }
}

// --- RSSI 警報邏輯 ---
function checkRSSIAlarm(rssi) {
  if (!alarmEnabled || dialogShowing || !isConnected || !rssiMonitoringActive) return;

  if (rssi < -70) {
    lowSignalCount++;
    if (lowSignalCount >= 3) {
      dialogShowing = true;
      showAlarmDialog();
    }
  } else {
    lowSignalCount = 0;
  }
}

// --- UI 事件處理 ---
async function handleConnectClick() {
  if (isConnected) {
    await disconnectBLE();
  } else {
    updateConnectionStatus('searching');
    await connectBLE();
  }
}

function handleAlarmToggle(enabled) {
  alarmEnabled   = enabled;
  lowSignalCount = 0;
  if (!enabled) {
    sendCommand('RESET');
  }
}

function sendAlarm() {
  sendCommand('ALARM_ON');
}

function resetAlarm() {
  sendCommand('RESET');
}

// --- 對話框按鈕 ---
function confirmAlarm() {
  hideAlarmDialog();
  dialogShowing = false;
  sendCommand('ALARM_ON');
}

function disableAlarm() {
  hideAlarmDialog();
  dialogShowing  = false;
  alarmEnabled   = false;
  lowSignalCount = 0;
  document.getElementById('switchAlarm').checked = false;
  sendCommand('RESET');
}

// --- 位置按鈕 ---
async function refreshLocation() {
  try {
    var pos  = await getCurrentLocation();
    var time = saveLocation(pos.lat, pos.lng);
    updateLocationDisplay(pos.lat, pos.lng, time, !isConnected);
  } catch (e) {
    alert('無法取得 GPS 位置：' + e.message);
  }
}

function openGoogleMaps() {
  if (!lastLatitude || !lastLongitude) {
    alert('尚無位置資料，請先連線並更新位置');
    return;
  }
  var url = 'https://www.google.com/maps/search/?api=1&query=' + lastLatitude + ',' + lastLongitude;
  window.open(url, '_blank');
}
