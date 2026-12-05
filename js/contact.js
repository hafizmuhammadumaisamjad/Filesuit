(function () {
  const form = document.getElementById("contact-form");
  if (!form) return;

  // The group's email address is set once, in contact.html (data-email on the form).
  const email = form.dataset.email;
  const link = document.getElementById("email-link");
  link.textContent = email;
  link.href = "mailto:" + email;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const topic = document.getElementById("topic").value;
    const name = document.getElementById("name").value.trim();
    const message = document.getElementById("message").value.trim();

    const body = (name ? "From: " + name + "\n\n" : "") + message;
    const mailtoUrl =
      "mailto:" +
      email +
      "?subject=" +
      encodeURIComponent("FileSuit: " + topic) +
      "&body=" +
      encodeURIComponent(body);

    // Create a temporary anchor and click it — more reliable than
    // window.location.href for mailto links in Chrome desktop
    const a = document.createElement("a");
    a.href = mailtoUrl;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });

  // FAQ accordion — same behavior as index.html
  const faqQuestions = document.querySelectorAll(".faqQuestion");
  faqQuestions.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const isOpen = btn.getAttribute("aria-expanded") === "true";
      const answer = btn.nextElementSibling;
      const toggle = btn.querySelector(".faqToggle");

      faqQuestions.forEach(function (otherBtn) {
        if (otherBtn !== btn) {
          otherBtn.setAttribute("aria-expanded", "false");
          const otherToggle = otherBtn.querySelector(".faqToggle");
          if (otherToggle) otherToggle.textContent = "+";
          if (otherBtn.nextElementSibling) {
            otherBtn.nextElementSibling.hidden = true;
          }
        }
      });

      btn.setAttribute("aria-expanded", !isOpen);
      if (toggle) toggle.textContent = !isOpen ? "\u2212" : "+";
      if (answer) answer.hidden = isOpen;
    });
  });
})();
