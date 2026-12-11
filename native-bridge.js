/* 営収分析 ネイティブ版ブリッジ
   アプリ（Capacitor）で動いているときだけ、navigator.geolocation を
   バックグラウンド対応のプラグイン(@capacitor-community/background-geolocation)に差し替える。
   → 既存の「乗務開始/終了」の録跡コードがそのまま、別アプリを開いても・画面ロック中でも動く。
   Web（ブラウザ）で開いたときは何もしない（従来どおり）。 */
(function(){
  function setup(){
    var C = window.Capacitor;
    if(!(C && C.isNativePlatform && C.isNativePlatform())) return false;      // アプリでなければ何もしない
    var BG = C.Plugins && C.Plugins.BackgroundGeolocation;
    if(!BG) return false;                                                     // プラグイン未準備
    if(navigator.geolocation && navigator.geolocation.__bgPatched) return true;
    var watchers = {}, nextId = 1;
    try{ navigator.geolocation.__bgPatched = true; }catch(e){ return false; }

    function toPos(loc){
      return { coords:{
          latitude: loc.latitude, longitude: loc.longitude,
          accuracy: loc.accuracy || 0,
          altitude: (loc.altitude==null? null : loc.altitude), altitudeAccuracy: null,
          heading: (loc.bearing==null? null : loc.bearing),
          speed: (loc.speed==null? null : loc.speed) },
        timestamp: loc.time || Date.now() };
    }

    // 連続記録（乗務開始→終了）
    navigator.geolocation.watchPosition = function(success, error, opts){
      var id = nextId++;
      BG.addWatcher({
        backgroundMessage: '乗務を記録中（タップで営収分析に戻る）',
        backgroundTitle:   '営収分析 — 乗務記録中',
        requestPermissions: true,
        stale: false,
        distanceFilter: 5            // 5mごと（ほぼ常時）
      }, function(location, err){
        if(err){
          if(error) error({ code: (err.code==='NOT_AUTHORIZED'?1:2), message: (err && err.message) || 'GPSエラー' });
          if(err.code === 'NOT_AUTHORIZED'){
            if(confirm('位置情報が「常に許可」になってない。設定を開く？')) BG.openSettings();
          }
          return;
        }
        if(location && success) success(toPos(location));
      }).then(function(wid){ watchers[id] = wid; });
      return id;
    };
    navigator.geolocation.clearWatch = function(id){
      var wid = watchers[id];
      if(wid){ BG.removeWatcher({ id: wid }); delete watchers[id]; }
    };
    // 現在地（1回だけ）
    navigator.geolocation.getCurrentPosition = function(success, error, opts){
      var p = BG.addWatcher({ requestPermissions:true, stale:true, distanceFilter:0 }, function(location, err){
        p.then(function(wid){ BG.removeWatcher({ id: wid }); });
        if(err){ if(error) error({ code:2, message:(err&&err.message)||'GPSエラー' }); return; }
        if(location && success) success(toPos(location));
      });
    };
    console.log('[営収分析] background-geolocation bridge: ON');
    return true;
  }

  if(!setup()){
    var tries = 0;
    var t = setInterval(function(){ if(setup() || ++tries > 60) clearInterval(t); }, 100);
    document.addEventListener('deviceready', setup, { once:true });
  }
})();
