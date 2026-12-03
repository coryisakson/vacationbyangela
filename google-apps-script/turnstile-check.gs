/**
 * Spam checks for the vacationbyangela.com trip inquiry form.
 *
 * SETUP (one time, in the Apps Script editor):
 *   1. Project Settings (gear icon) -> Script Properties -> Add script property
 *        Property: TURNSTILE_SECRET
 *        Value:    the Turnstile widget's SECRET key from the Cloudflare dashboard
 *                  (Turnstile -> "vacationbyangela contact form" -> Settings).
 *      Never paste the secret into this code or the website.
 *   2. Add this file to the project (or paste it below the existing code).
 *   3. At the very top of your existing doPost(e), after the JSON body is parsed
 *      into a variable (called `data` here), add:
 *
 *        if (!isLikelyHuman_(data)) {
 *          return ContentService.createTextOutput('ok'); // drop silently
 *        }
 *
 *   4. Deploy -> Manage deployments -> edit the existing deployment ->
 *      Version: "New version" -> Deploy. Editing the EXISTING deployment keeps
 *      the same /exec URL, so the website doesn't need to change.
 */

var MIN_FILL_MS = 4000;

function isLikelyHuman_(data) {
  if (!data) return false;

  // Honeypot: real visitors never see this field.
  if (data.company_website) return false;

  // Timing: submitted faster than a person could fill the form.
  if (typeof data.elapsedMs !== 'number' || data.elapsedMs < MIN_FILL_MS) return false;

  return verifyTurnstile_(data.turnstileToken);
}

function verifyTurnstile_(token) {
  if (!token) return false;

  var secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (!secret) {
    // Misconfigured: fail open so real inquiries aren't lost, and log it.
    console.error('TURNSTILE_SECRET script property is not set; skipping Turnstile check.');
    return true;
  }

  try {
    var res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'post',
      payload: { secret: secret, response: token },
      muteHttpExceptions: true
    });
    var result = JSON.parse(res.getContentText());
    if (!result.success) {
      console.warn('Turnstile rejected submission: ' + JSON.stringify(result['error-codes']));
    }
    return result.success === true;
  } catch (err) {
    // Cloudflare unreachable: fail open rather than lose a real inquiry.
    console.error('Turnstile verify error: ' + err);
    return true;
  }
}
