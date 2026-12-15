(function () {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const email = "business@umaisamjad.com";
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

    //Windows Compatibility
    const a = document.createElement("a");
    a.href = mailtoUrl;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });

  // FAQ accordion
  const faqQuestions = document.querySelectorAll(".faqQuestion");
  faqQuestions.forEach(function (elem) {
    elem.addEventListener("click", function () {
      const isOpen = elem.getAttribute("aria-expanded") === "true";
      const answer = elem.nextElementSibling;
      const toggle = elem.querySelector(".faqToggle");

      faqQuestions.forEach(function (otherelem) {
        if (otherelem !== elem) {
          otherelem.setAttribute("aria-expanded", "false");
          const otherToggle = otherelem.querySelector(".faqToggle");
          if (otherToggle) otherToggle.textContent = "+";
          if (otherelem.nextElementSibling) {
            otherelem.nextElementSibling.hidden = true;
          }
        }
      });

      elem.setAttribute("aria-expanded", !isOpen);
      if (toggle) toggle.textContent = !isOpen ? "\u2212" : "+";
      if (answer) answer.hidden = isOpen;
    });
  });
})();
