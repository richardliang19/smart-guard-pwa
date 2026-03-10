// ===== BLE 連線模組 =====
// NUS (Nordic UART Service) — 與 ESP32-C3 相同 UUID

var SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
var TX_UUID      = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // ESP32 → App (Notify)
var RX_UUID      = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // App → ESP32 (Write)

var bleDevice         = null;
var rxCharacteristic  = null;

async function connectBLE() {
  if (!navigator.bluetooth) {
    alert('此瀏覽器不支援 Web Bluetooth\n請使用 Chrome / Edge（Android 或桌面版）');
    updateConnectionStatus('disconnected');
    return;
  }

  try {
    bleDevice = await navigator.bluetooth.requestDevice({
      filters: [{ name: 'ESP32_Smart_Guard' }],
      optionalServices: [SERVICE_UUID]
    });

    bleDevice.addEventListener('gattserverdisconnected', function() {
      isConnected = false;
      stopRSSIMonitoring();
      handleDisconnect();
    });

    var server  = await bleDevice.gatt.connect();
    var service = await server.getPrimaryService(SERVICE_UUID);
    var txChar  = await service.getCharacteristic(TX_UUID);
    rxCharacteristic = await service.getCharacteristic(RX_UUID);

    await txChar.startNotifications();
    txChar.addEventListener('characteristicvaluechanged', function(event) {
      var value = new TextDecoder().decode(event.target.value).trim();
      processMessage(value);
    });

    isConnected = true;
    onConnected();
    startRSSIMonitoring();

  } catch (error) {
    // NotFoundError = 使用者取消，不顯示錯誤
    if (error.name !== 'NotFoundError') {
      console.error('BLE connect error:', error);
      onConnectError(error);
    } else {
      updateConnectionStatus('disconnected');
    }
  }
}

async function disconnectBLE() {
  stopRSSIMonitoring();
  if (bleDevice && bleDevice.gatt.connected) {
    await bleDevice.gatt.disconnect();
  }
}

async function sendCommand(command) {
  if (!rxCharacteristic) return;
  try {
    await rxCharacteristic.writeValue(new TextEncoder().encode(command));
    console.log('Sent:', command);
  } catch (error) {
    console.error('Send error:', error);
  }
}

// ===== RSSI 監測 =====
// 注意：ESP32 連線後停止廣播，watchAdvertisements 可能無法取得 RSSI
// 當 RSSI 不可用時，手動警報按鈕仍可正常使用

function handleAdvertisement(event) {
  currentRSSI = event.rssi;
  updateRSSI(currentRSSI);
  checkRSSIAlarm(currentRSSI);
}

async function startRSSIMonitoring() {
  if (!bleDevice || !bleDevice.watchAdvertisements) return;
  try {
    await bleDevice.watchAdvertisements();
    bleDevice.addEventListener('advertisementreceived', handleAdvertisement);
  } catch (e) {
    // 靜默失敗 — RSSI 顯示 "--"，其他功能不受影響
    console.warn('RSSI monitoring unavailable (device stopped advertising after connect)');
  }
}

function stopRSSIMonitoring() {
  if (!bleDevice) return;
  try {
    bleDevice.removeEventListener('advertisementreceived', handleAdvertisement);
    if (bleDevice.unwatchAdvertisements) bleDevice.unwatchAdvertisements();
  } catch (e) { /* ignore */ }
  currentRSSI = null;
  updateRSSI(null);
}
