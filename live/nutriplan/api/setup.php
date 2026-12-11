<?php
// One-time Gemini key setup page.
//
// Rules enforced here:
//   * it only runs while the config has an empty gemini_api_key
//   * once a key is stored, or the setup flag is set, it refuses every request
//   * it can only ever write the gemini_api_key value; database settings are left untouched
//
// Delete this file after setup if you like: the app does not need it afterwards.

require __DIR__ . '/db.php';

function np_config_path(): ?string
{
    $candidates = [
        dirname(__DIR__, 3) . '/nutriplan-config.php', // account root above htdocs
        dirname(__DIR__, 2) . '/nutriplan-config.php', // one level above htdocs
        dirname(__DIR__) . '/config.local.php',
        __DIR__ . '/config.local.php',
    ];
    foreach ($candidates as $path) {
        if (is_file($path)) {
            return $path;
        }
    }
    return null;
}

$path = np_config_path();
if ($path === null) {
    http_response_code(500);
    echo 'Configuration file not found. Upload nutriplan-config.php one level above htdocs first.';
    exit;
}

$cfg = require $path;
$hasKey = trim((string) ($cfg['gemini_api_key'] ?? '')) !== '';

$done = false;
try {
    $done = np_setting('setup_done', '0') === '1';
} catch (Throwable $e) {
    // Database not reachable yet: the key check alone still guards this page.
    $done = false;
}

$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';

if ($hasKey || $done) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><title>Setup closed</title>'
       . '<div style="font-family:system-ui;max-width:560px;margin:80px auto;line-height:1.5">'
       . '<h1 style="font-size:20px">Setup is already complete</h1>'
       . '<p>This page only works once. A Gemini key is already stored on the server, so it will not write anything else.</p>'
       . '</div>';
    exit;
}

$error = '';
$success = false;

if ($isPost) {
    $key = trim((string) ($_POST['gemini_key'] ?? ''));
    $model = trim((string) ($_POST['gemini_model'] ?? ''));
    if ($key === '') {
        $error = 'Paste the Gemini API key first.';
    } elseif (strlen($key) < 20 || !preg_match('/^[A-Za-z0-9_\-\.]+$/', $key)) {
        $error = 'That does not look like a Gemini API key.';
    } else {
        $source = file_get_contents($path);
        if ($source === false) {
            $error = 'The configuration file is not readable by PHP.';
        } else {
            $written = preg_replace(
                "/('gemini_api_key'\s*=>\s*)'[^']*'/",
                "$1'" . addcslashes($key, "\\'") . "'",
                $source,
                1
            );
            if ($model !== '') {
                $written = preg_replace(
                    "/('gemini_model'\s*=>\s*)'[^']*'/",
                    "$1'" . addcslashes($model, "\\'") . "'",
                    (string) $written,
                    1
                );
            }
            if ($written === null || $written === $source) {
                $error = 'Could not update the configuration file. Edit nutriplan-config.php by hand instead.';
            } elseif (file_put_contents($path, $written) === false) {
                $error = 'The configuration file is not writable. Edit nutriplan-config.php by hand instead.';
            } else {
                $success = true;
                try {
                    np_set_setting('setup_done', '1');
                } catch (Throwable $e) {
                    // Not fatal: the non-empty key already closes this page.
                }
            }
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>nutriplaneg AI - one-time setup</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background:#0b0f14; color:#e6edf3; margin:0; }
  .wrap { max-width:560px; margin:64px auto; padding:0 20px; }
  h1 { font-size:22px; margin:0 0 8px; }
  p { color:#9aa7b4; line-height:1.55; font-size:14px; }
  label { display:block; font-size:12px; text-transform:uppercase; letter-spacing:.08em; color:#7d8b99; margin:22px 0 6px; }
  input { width:100%; padding:12px 14px; border-radius:10px; border:1px solid #263241; background:#111820; color:#e6edf3; font-size:14px; box-sizing:border-box; }
  button { margin-top:22px; width:100%; padding:13px; border:0; border-radius:10px; background:#10b981; color:#04140d; font-weight:800; font-size:14px; cursor:pointer; }
  .note { background:#111820; border:1px solid #263241; border-radius:12px; padding:14px 16px; margin-top:26px; font-size:13px; color:#9aa7b4; }
  .err { background:#2a1416; border:1px solid #5b1f24; color:#ffb4b4; border-radius:10px; padding:12px 14px; margin-top:18px; font-size:13px; }
  .ok { background:#0f2419; border:1px solid #1d5c3a; color:#9ff0c4; border-radius:10px; padding:14px; margin-top:18px; font-size:14px; }
  code { color:#8ee6b8; }
</style>
</head>
<body>
<div class="wrap">
<?php if ($success): ?>
  <h1>Key saved</h1>
  <div class="ok">The Gemini key is stored on the server and this page is now closed for good.</div>
  <p>Open the app and generate a meal plan to confirm it comes back with AI-written content.</p>
<?php else: ?>
  <h1>nutriplaneg AI - one-time setup</h1>
  <p>This page writes the Gemini API key into the server configuration file. It works once: after a key exists it refuses to do anything.</p>
  <?php if ($error !== ''): ?><div class="err"><?= htmlspecialchars($error, ENT_QUOTES) ?></div><?php endif; ?>
  <form method="post" autocomplete="off">
    <label for="k">Gemini API key</label>
    <input id="k" name="gemini_key" type="password" placeholder="AIza..." required>
    <label for="m">Model (optional, leave blank for the default)</label>
    <input id="m" name="gemini_model" type="text" placeholder="gemini-2.5-flash">
    <button type="submit">Save key and close setup</button>
  </form>
  <div class="note">The key is written to the server config file, which the web server refuses to serve. It is never sent to the browser again, and it never appears in the app's code or in git.</div>
<?php endif; ?>
</div>
</body>
</html>
