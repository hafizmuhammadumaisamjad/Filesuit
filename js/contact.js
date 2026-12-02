// contact.js: the contact form on contact.html.
// FileSuit has no server, so "Send" opens the visitor's own email app
// with the message filled in. Nothing is stored by FileSuit.

(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;

  // The group's email address is set once, in contact.html (data-email on the form).
  const email = form.dataset.email;
  const link = document.getElementById('email-link');
  link.textContent = email;
  link.href = 'mailto:' + email;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const topic = document.getElementById('topic').value;
    const name = document.getElementById('name').value.trim();
    const message = document.getElementById('message').value.trim();

    const body = (name ? 'From: ' + name + '\n\n' : '') + message;
    window.location.href = 'mailto:' + email +
      '?subject=' + encodeURIComponent('FileSuit: ' + topic) +
      '&body=' + encodeURIComponent(body);
  });
})();
