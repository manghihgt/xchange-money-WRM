/**
 * Navbar: เมนูผู้ใช้แบบ dropdown แสดงเครดิต + ประวัติ
 */
(function() {
  function renderHeaderUser() {
    var spot = document.getElementById('header-user-spot');
    if (!spot) return;
    var user = typeof Auth !== 'undefined' && Auth.getCurrentUser ? Auth.getCurrentUser() : null;
    if (user) {
      spot.innerHTML =
        '<div class="header-user-wrap">' +
        '  <button type="button" class="header-user-btn" id="header-user-btn" aria-expanded="false">' +
        '    <span class="avatar">' + (user.schoolId.charAt(0) || '?') + '</span>' +
        '    <span>เลข ' + user.schoolId + '</span>' +
        '  </button>' +
        '  <div class="header-user-dropdown" id="header-user-dropdown">' +
        '    <div class="dropdown-credit">เครดิต: <span id="header-credit">0</span> ฿</div>' +
        '    <ul class="dropdown-menu">' +
        '      <li><a href="history.html"><span class="icon">💰</span> ประวัติการเติมเงิน</a></li>' +
        '      <li><a href="history.html"><span class="icon">💵</span> ประวัติการแลกเงิน</a></li>' +
        '    </ul>' +
        '    <div class="dropdown-logout">' +
        '      <button type="button" class="btn-logout" id="header-logout-btn">ออกจากระบบ</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      var btn = document.getElementById('header-user-btn');
      var dropdown = document.getElementById('header-user-dropdown');
      var logoutBtn = document.getElementById('header-logout-btn');
      if (btn && dropdown) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          dropdown.classList.toggle('show');
          btn.setAttribute('aria-expanded', dropdown.classList.contains('show'));
        });
        document.addEventListener('click', function() {
          dropdown.classList.remove('show');
          btn.setAttribute('aria-expanded', 'false');
        });
        dropdown.addEventListener('click', function(e) { e.stopPropagation(); });
      }
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
          e.preventDefault();
          if (typeof Auth !== 'undefined') Auth.logout();
          window.location.href = 'login.html';
        });
      }
      if (typeof FirebaseDB !== 'undefined' && FirebaseDB.getBalance && user.schoolId) {
        FirebaseDB.getBalance(user.schoolId).then(function(b) {
          var el = document.getElementById('header-credit');
          if (el) el.textContent = (typeof b === 'number' ? b : 0).toLocaleString();
        });
      }
    } else {
      spot.innerHTML = '<a href="login.html" class="btn-login">เข้าสู่ระบบ</a>';
    }
  }
  window.renderHeaderUser = renderHeaderUser;
  window.updateHeaderCredit = function() {
    var user = typeof Auth !== 'undefined' && Auth.getCurrentUser ? Auth.getCurrentUser() : null;
    if (!user || typeof FirebaseDB === 'undefined' || !FirebaseDB.getBalance) return;
    FirebaseDB.getBalance(user.schoolId).then(function(b) {
      var el = document.getElementById('header-credit');
      if (el) el.textContent = (typeof b === 'number' ? b : 0).toLocaleString();
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { setTimeout(renderHeaderUser, 0); });
  } else {
    setTimeout(renderHeaderUser, 0);
  }
})();
