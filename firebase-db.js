/**
 * Firebase Realtime Database - ยอดในเว็บ, เติมเงิน, ประวัติแลก, หลังบ้าน
 */
(function() {
  var db = null;
  var FEE_BAHT = 3;

  function init() {
    if (typeof firebase === 'undefined' || !window.FIREBASE_CONFIG) return false;
    var cfg = window.FIREBASE_CONFIG;
    if (!cfg.apiKey || cfg.apiKey.indexOf('ใส่') === 0) return false;
    try {
      firebase.initializeApp(cfg);
      db = firebase.database();
      if (window.EXCHANGE_CONFIG && window.EXCHANGE_CONFIG.feeBaht != null)
        FEE_BAHT = window.EXCHANGE_CONFIG.feeBaht;
      return true;
    } catch (e) {
      console.warn('Firebase init error:', e);
      return false;
    }
  }

  function ensureDb() {
    if (db) return true;
    return init();
  }

  /** ยอดเงินในเว็บ (บาท) */
  function getBalance(schoolId) {
    if (!ensureDb()) return Promise.resolve(0);
    return db.ref('balances/' + schoolId).once('value').then(function(snap) {
      var v = snap.val();
      return typeof v === 'number' ? v : 0;
    }).catch(function() { return 0; });
  }

  /** เพิ่มยอด (ใช้เมื่อแอดมินยืนยันเติมเงิน) */
  function addBalance(schoolId, amount) {
    if (!ensureDb()) return Promise.resolve(false);
    var ref = db.ref('balances/' + schoolId);
    return ref.transaction(function(current) {
      return (current || 0) + amount;
    }).then(function() { return true; }).catch(function() { return false; });
  }

  /** หักยอด (ใช้เมื่อขอแลกเงิน) */
  function deductBalance(schoolId, amount) {
    if (!ensureDb()) return Promise.resolve(false);
    var ref = db.ref('balances/' + schoolId);
    return ref.transaction(function(current) {
      var cur = current || 0;
      if (cur < amount) return undefined;
      return cur - amount;
    }).then(function(r) { return r.committed; }).catch(function() { return false; });
  }

  /** สร้างคำขอเติมเงิน */
  function createTopup(schoolId, amount, note) {
    if (!ensureDb()) return Promise.resolve(null);
    var payload = {
      schoolId: schoolId,
      amount: amount,
      note: note || '',
      status: 'pending',
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    return db.ref('topups').push(payload).then(function(snap) { return snap.key; }).catch(function() { return null; });
  }

  /** รายการเติมเงินของ user */
  function listTopupsByUser(schoolId) {
    if (!ensureDb()) return Promise.resolve([]);
    return db.ref('topups').orderByChild('schoolId').equalTo(schoolId).once('value').then(function(snap) {
      var list = [];
      snap.forEach(function(c) {
        var v = c.val();
        v.id = c.key;
        list.push(v);
      });
      list.sort(function(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      return list;
    }).catch(function() { return []; });
  }

  /** รายการเติมเงินทั้งหมด (สำหรับแอดมิน) */
  function listAllTopups() {
    if (!ensureDb()) return Promise.resolve([]);
    return db.ref('topups').once('value').then(function(snap) {
      var list = [];
      snap.forEach(function(c) {
        var v = c.val();
        v.id = c.key;
        list.push(v);
      });
      list.sort(function(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      return list;
    }).catch(function() { return []; });
  }

  /** แอดมินยืนยันเติมเงิน → เพิ่มยอด */
  function confirmTopup(topupId) {
    if (!ensureDb()) return Promise.resolve(false);
    return db.ref('topups/' + topupId).once('value').then(function(snap) {
      var t = snap.val();
      if (!t || t.status !== 'pending') return false;
      return addBalance(t.schoolId, t.amount).then(function(ok) {
        if (!ok) return false;
        return db.ref('topups/' + topupId).update({
          status: 'confirmed',
          confirmedAt: firebase.database.ServerValue.TIMESTAMP
        }).then(function() { return true; });
      });
    }).catch(function() { return false; });
  }

  /** บันทึกคำขอแลก (และหักยอดจาก balance) */
  function saveExchangeRequest(data) {
    if (!ensureDb()) return Promise.resolve(null);
    var total = (data.amount || 0) + (data.fee || FEE_BAHT);
    var schoolId = data.schoolId || '';
    return deductBalance(schoolId, total).then(function(deducted) {
      if (!deducted) return null;
      var payload = {
        amount: data.amount,
        fee: data.fee || FEE_BAHT,
        total: total,
        schoolId: schoolId,
        name: data.name || '',
        room: data.room || '',
        contact: data.contact || '',
        status: 'pending',
        createdAt: firebase.database.ServerValue.TIMESTAMP
      };
      return db.ref('exchange_requests').push(payload).then(function(snap) {
        return snap.key;
      }).catch(function() {
        addBalance(schoolId, total);
        return null;
      });
    });
  }

  /** รายการแลกของ user */
  function listExchangesByUser(schoolId) {
    if (!ensureDb()) return Promise.resolve([]);
    return db.ref('exchange_requests').orderByChild('schoolId').equalTo(schoolId).once('value').then(function(snap) {
      var list = [];
      snap.forEach(function(c) {
        var v = c.val();
        v.id = c.key;
        list.push(v);
      });
      list.sort(function(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      return list;
    }).catch(function() { return []; });
  }

  /** รายการแลกทั้งหมด (แอดมิน) */
  function listAllExchanges() {
    if (!ensureDb()) return Promise.resolve([]);
    return db.ref('exchange_requests').once('value').then(function(snap) {
      var list = [];
      snap.forEach(function(c) {
        var v = c.val();
        v.id = c.key;
        list.push(v);
      });
      list.sort(function(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      return list;
    }).catch(function() { return []; });
  }

  /** แอดมินทำเครื่องหมายจ่ายเงินแล้ว */
  function completeExchange(exchangeId) {
    if (!ensureDb()) return Promise.resolve(false);
    return db.ref('exchange_requests/' + exchangeId).update({
      status: 'completed',
      completedAt: firebase.database.ServerValue.TIMESTAMP
    }).then(function() { return true; }).catch(function() { return false; });
  }

  window.FirebaseDB = {
    init: init,
    isReady: function() { return !!db; },
    getBalance: getBalance,
    addBalance: addBalance,
    deductBalance: deductBalance,
    createTopup: createTopup,
    listTopupsByUser: listTopupsByUser,
    listAllTopups: listAllTopups,
    confirmTopup: confirmTopup,
    saveExchangeRequest: saveExchangeRequest,
    listExchangesByUser: listExchangesByUser,
    listAllExchanges: listAllExchanges,
    completeExchange: completeExchange
  };
})();
