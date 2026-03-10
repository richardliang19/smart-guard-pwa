// 全域狀態 — 所有模組共享
// 使用 var 確保成為 window 屬性，跨 script 標籤可存取

var isConnected = false;
var currentRSSI = null;
var alarmEnabled = true;
var lowSignalCount = 0;
var dialogShowing = false;
var rssiMonitoringActive = false; // OPEN 時 true，CLOSE 時 false

var lastLatitude = 0;
var lastLongitude = 0;
var lastLocationTime = '';

var batteryPercent = null;
var batteryVoltage = null;
