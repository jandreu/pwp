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
    <div class="check-options">
      <button type="button" id="new-check">New challenge</button>
      <button type="button" id="switch-check">Use audio</button>
    </div>
    <div id="visual-check">
      <div class="check-prompt">
        <img width="64" height="64" alt="Sample shape">
        <span id="shape-instructions">Select every matching shape. Ignore colour, size and rotation.</span>
      </div>
      <div id="shape-tiles" role="group" aria-labelledby="shape-instructions"></div>
    </div>
    <div id="audio-check" hidden>
      <label for="email-answer">Enter the six digits you hear.</label>
      <audio controls aria-label="Spoken digits"></audio>
      <input id="email-answer" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" required disabled aria-describedby="email-status">
    </div>
    <button type="submit">Verify and show email</button>
  </form>
  <div id="email-status" role="status"></div>
  <noscript>Enable JavaScript to complete the email check.</noscript>
</div>
<script src="/js/email-check.js" defer></script>

