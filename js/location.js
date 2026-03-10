// ===== GPS 定位與 LocalStorage 模組 =====

var locationInterval = null;

function loadSavedLocation() {
  return {
    lat:  parseFloat(localStorage.getItem('lastLat'))  || 0,
    lng:  parseFloat(localStorage.getItem('lastLng'))  || 0,
    time: localStorage.getItem('lastTime') || ''
  };
}

function saveLocation(lat, lng) {
  var now = new Date();
  var timeStr = now.toLocaleString('zh-TW', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  localStorage.setItem('lastLat',  lat);
  localStorage.setItem('lastLng',  lng);
  localStorage.setItem('lastTime', timeStr);

  // 更新全域狀態
  lastLatitude     = lat;
  lastLongitude    = lng;
  lastLocationTime = timeStr;
  return timeStr;
}

function getCurrentLocation() {
  return new Promise(function(resolve, reject) {
    if (!navigator.geolocation) {
      reject(new Error('此裝置不支援 GPS'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      function(pos) {
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      function(err) {
        reject(err);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  });
}

function startLocationTracking() {
  if (locationInterval) return;

  // 立即取一次
  getCurrentLocation()
    .then(function(pos) {
      var time = saveLocation(pos.lat, pos.lng);
      updateLocationDisplay(pos.lat, pos.lng, time, false);
    })
    .catch(function(err) { console.warn('GPS error:', err.message); });

  // 每 15 秒更新
  locationInterval = setInterval(function() {
    if (!isConnected) return;
    getCurrentLocation()
      .then(function(pos) {
        var time = saveLocation(pos.lat, pos.lng);
        updateLocationDisplay(pos.lat, pos.lng, time, false);
      })
      .catch(function(err) { console.warn('GPS error:', err.message); });
  }, 15000);
}

function stopLocationTracking() {
  if (locationInterval) {
    clearInterval(locationInterval);
    locationInterval = null;
  }
}
