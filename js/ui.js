// ===== UI 更新模組 =====

var mapInstance = null;
var mapMarker = null;

function updateConnectionStatus(state) {
  var lblStatus  = document.getElementById('lblStatus');
  var btnConnect = document.getElementById('btnConnect');

  var config = {
    disconnected: { text: '等待連線',   cls: 'disconnected', btn: '🔗 自動連線', btnCls: 'btn-primary'  },
    searching:    { text: '正在搜尋...', cls: 'searching',    btn: '⏳ 搜尋中...',  btnCls: 'btn-primary'  },
    connected:    { text: '已連線 ✓',   cls: 'connected',    btn: '🔌 斷開連線',  btnCls: 'btn-danger'   },
    error:        { text: '已斷線',     cls: 'error',        btn: '🔗 重新連線',  btnCls: 'btn-primary'  }
  };

  var s = config[state] || config.disconnected;
  lblStatus.textContent = s.text;
  lblStatus.className   = 'status-text ' + s.cls;
  btnConnect.textContent = s.btn;
  btnConnect.className   = 'btn ' + s.btnCls;
}

function updateRSSI(rssi) {
  var el = document.getElementById('lblRSSI');
  if (rssi === null || rssi === undefined) {
    el.textContent = '--';
    el.className = 'secondary-text';
    return;
  }
  var bars = rssi >= -50 ? '●●●●' : rssi >= -70 ? '●●●○' : rssi >= -90 ? '●●○○' : '●○○○';
  el.textContent = rssi + ' dBm ' + bars;
  el.className = 'secondary-text';
}

function updateBattery(percent, voltage) {
  var el = document.getElementById('lblBattery');
  if (percent === null || percent === undefined) {
    el.textContent = '--';
    el.className = 'secondary-text';
    return;
  }
  el.textContent = voltage ? percent + '% (' + voltage + 'V)' : percent + '%';
  var cls = percent >= 50 ? 'battery-high' : percent >= 20 ? 'battery-medium' : 'battery-low';
  el.className = 'secondary-text ' + cls;
}

function updateDeviceStatus(status) {
  var el = document.getElementById('lblDeviceStatus');
  if (status === 'OPEN') {
    el.innerHTML = '<span class="device-icon">🔓</span><span class="device-text open">分開</span>';
  } else if (status === 'CLOSE') {
    el.innerHTML = '<span class="device-icon">🔒</span><span class="device-text closed">鎖上</span>';
  } else {
    el.innerHTML = '<span class="device-icon">--</span><span class="device-text">未知</span>';
  }
}

function updateLocationDisplay(lat, lng, time, isLastKnown) {
  var lblLoc  = document.getElementById('lblLocation');
  var lblTime = document.getElementById('lblLocationTime');

  if (!lat && !lng) {
    lblLoc.textContent = '尚無位置資料';
    lblLoc.className   = 'location-text';
    lblTime.textContent = '--';
    return;
  }

  if (isLastKnown) {
    lblLoc.innerHTML  = '⚠️ 最後已知位置<br>' + lat.toFixed(6) + ', ' + lng.toFixed(6);
    lblLoc.className  = 'location-text last-known';
  } else {
    lblLoc.textContent = lat.toFixed(6) + ', ' + lng.toFixed(6);
    lblLoc.className   = 'location-text';
  }

  lblTime.textContent = time ? '更新時間：' + time : '--';
  updateMap(lat, lng);
}

function initMap(lat, lng) {
  if (mapInstance) return;

  var defaultLat = (lat && lat !== 0) ? lat : 25.0330;
  var defaultLng = (lng && lng !== 0) ? lng : 121.5654;

  mapInstance = L.map('map', { zoomControl: true }).setView([defaultLat, defaultLng], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(mapInstance);

  if (lat && lat !== 0) {
    mapMarker = L.marker([lat, lng])
      .addTo(mapInstance)
      .bindPopup('最後連線位置')
      .openPopup();
  }
}

function updateMap(lat, lng) {
  if (!mapInstance) {
    initMap(lat, lng);
    return;
  }
  if (mapMarker) {
    mapMarker.setLatLng([lat, lng]);
  } else {
    mapMarker = L.marker([lat, lng])
      .addTo(mapInstance)
      .bindPopup('最後連線位置');
  }
  mapInstance.setView([lat, lng], mapInstance.getZoom());
}

function showAlarmDialog() {
  document.getElementById('alarmDialog').classList.remove('hidden');
}

function hideAlarmDialog() {
  document.getElementById('alarmDialog').classList.add('hidden');
}
