+++
# Contact widget.
widget = "contact"  # See https://sourcethemes.com/academic/docs/page-builder/
headless = true  # This file represents a page section.
active = true  # Activate this widget? true/false
weight = 130  # Order that this section will appear.

title = "Contact"
subtitle = ""

email_form = 0
+++

<div id="email-check">
  <button type="button" hidden>Show email address</button>
  <form hidden>
    <label for="email-answer"></label>
    <input id="email-answer" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{1,2}" maxlength="2" required aria-describedby="email-status">
    <button type="submit">Show email</button>
  </form>
  <div id="email-status" role="status"></div>
  <noscript>Enable JavaScript to complete the email check.</noscript>
</div>
<script src="/js/email-check.js" defer></script>

