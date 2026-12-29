// Demo-only: no server on GitHub Pages. Booking drawer generates a DEMO
// confirmation number client-side (labelled demo, WhatsApp/email/Fresha links);
// on WordPress hosting the real engine emails treesspa@gmail.com.
window.TS_DEMO = true;
document.addEventListener('DOMContentLoaded', function () {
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
