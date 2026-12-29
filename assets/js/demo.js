// Demo-only: email forms cannot send on static hosting -> route to WhatsApp
document.addEventListener('DOMContentLoaded', function () {
  var send = document.querySelector('.ts-drawer-send');
  if (send) {
    send.textContent = 'Send by email (demo — please use WhatsApp)';
    send.addEventListener('click', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var st = document.querySelector('.ts-drawer-status');
      if (st) st.textContent = 'This is a demo, so email booking is off — please tap \u201cConfirm on WhatsApp\u201d above.';
    }, true);
  }
  document.querySelectorAll('form.wpcf7-form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var out = f.querySelector('.wpcf7-response-output');
      if (out) { out.style.display = 'block';
        out.textContent = 'Demo version: email booking is off here. Please book via WhatsApp +84 888 343 779.'; }
      window.open('https://wa.me/84888343779?text=' +
        encodeURIComponent('Hello Trees Spa, I would like to book a treatment.'), '_blank', 'noopener');
    }, true);
  });
});
