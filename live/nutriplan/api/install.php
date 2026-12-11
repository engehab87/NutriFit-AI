<?php
// One-time installer: writes the server configuration and imports the database schema.
// Guarded by a one-time token file that is deleted as soon as it succeeds.
// It refuses to run once a configuration file with a database password exists.

header('Content-Type: text/html; charset=utf-8');

$root = dirname(__DIR__, 3);          // account root, one level above htdocs
$appDir = dirname(__DIR__);           // htdocs/nutriplan
$tokenFile = __DIR__ . '/install.token';
$configTargets = [
    $root . '/nutriplan-config.php',
    $appDir . '/config.local.php',
];

function h(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES);
}

function existing_config(array $targets): ?string
{
    foreach ($targets as $path) {
        if (is_file($path)) {
            $cfg = @include $path;
            if (is_array($cfg) && trim((string) ($cfg['db_pass'] ?? '')) !== '') {
                return $path;
            }
        }
    }
    return null;
}

$already = existing_config($configTargets);
if ($already !== null) {
    echo '<!doctype html><meta charset="utf-8"><title>Installer closed</title>'
       . '<div style="font-family:system-ui;max-width:560px;margin:80px auto;line-height:1.5">'
       . '<h1 style="font-size:20px">Already installed</h1>'
       . '<p>A configuration file with database credentials already exists, so this installer will not write anything.</p>'
       . '</div>';
    exit;
}

$expected = is_file($tokenFile) ? trim((string) file_get_contents($tokenFile)) : '';
$given = (string) ($_GET['token'] ?? $_POST['token'] ?? '');
if ($expected === '' || !hash_equals($expected, $given)) {
    http_response_code(403);
    echo '<!doctype html><meta charset="utf-8"><title>Installer locked</title>'
       . '<div style="font-family:system-ui;max-width:560px;margin:80px auto;line-height:1.5">'
       . '<h1 style="font-size:20px">Installer locked</h1>'
       . '<p>This installer needs its one-time token, and the token file is missing or does not match.</p>'
       . '</div>';
    exit;
}

$error = '';
$done = false;
$log = [];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $host = trim((string) ($_POST['db_host'] ?? ''));
    $name = trim((string) ($_POST['db_name'] ?? ''));
    $user = trim((string) ($_POST['db_user'] ?? ''));
    $pass = (string) ($_POST['db_pass'] ?? '');
    $gemini = trim((string) ($_POST['gemini_key'] ?? ''));
    $model = trim((string) ($_POST['gemini_model'] ?? '')) ?: 'gemini-2.5-flash';

    if ($host === '' || $name === '' || $user === '' || $pass === '') {
        $error = 'Host, database name, user and password are all required.';
    } else {
        try {
            $pdo = new PDO("mysql:host=$host;dbname=$name;charset=utf8mb4", $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            ]);
            $log[] = 'Database connection OK.';

            $hasUsers = false;
            try {
                $pdo->query('SELECT 1 FROM users LIMIT 1');
                $hasUsers = true;
            } catch (Throwable $e) {
                $hasUsers = false;
            }

            if (!$hasUsers) {
                $schema = @file_get_contents($appDir . '/schema.sql');
                if ($schema === false) {
                    throw new RuntimeException('schema.sql is missing next to the app.');
                }
                $statements = array_filter(array_map('trim', preg_split('/;\s*\n/', $schema)));
                foreach ($statements as $stmt) {
                    if ($stmt === '' || strpos($stmt, '--') === 0) {
                        continue;
                    }
                    $pdo->exec($stmt);
                }
                $log[] = 'Schema imported (' . count($statements) . ' statements).';
            } else {
                $log[] = 'Tables already present, schema left alone.';
            }

            $config = [
                'db_host' => $host,
                'db_name' => $name,
                'db_user' => $user,
                'db_pass' => $pass,
                'gemini_api_key' => $gemini,
                'gemini_model' => $model,
            ];
            $php = "<?php\n// nutriplaneg AI server configuration. Do not commit this file.\nreturn "
                 . var_export($config, true) . ";\n";

            $written = null;
            foreach ([$root . '/nutriplan-config.php', $appDir . '/config.local.php'] as $target) {
                if (@file_put_contents($target, $php) !== false) {
                    $written = $target;
                    break;
                }
            }
            if ($written === null) {
                throw new RuntimeException('Could not write the configuration file. Neither location is writable.');
            }
            @chmod($written, 0640);
            $log[] = 'Configuration written to ' . $written;

            @unlink($tokenFile);
            $done = true;
        } catch (Throwable $e) {
            $error = $e->getMessage();
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>nutriplaneg AI - installer</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b0f14;color:#e6edf3;margin:0}
  .wrap{max-width:600px;margin:56px auto;padding:0 20px}
  h1{font-size:22px;margin:0 0 8px}
  p{color:#9aa7b4;line-height:1.55;font-size:14px}
  label{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#7d8b99;margin:18px 0 6px}
  input{width:100%;padding:11px 13px;border-radius:10px;border:1px solid #263241;background:#111820;color:#e6edf3;font-size:14px;box-sizing:border-box}
  button{margin-top:22px;width:100%;padding:13px;border:0;border-radius:10px;background:#10b981;color:#04140d;font-weight:800;font-size:14px;cursor:pointer}
  .err{background:#2a1416;border:1px solid #5b1f24;color:#ffb4b4;border-radius:10px;padding:12px 14px;margin-top:16px;font-size:13px}
  .ok{background:#0f2419;border:1px solid #1d5c3a;color:#9ff0c4;border-radius:10px;padding:14px;margin-top:16px;font-size:14px}
  ul{color:#9aa7b4;font-size:13px}
</style>
</head>
<body>
<div class="wrap">
<?php if ($done): ?>
  <h1>Installed</h1>
  <div class="ok">The app is configured and the database schema is in place. The installer token has been deleted.</div>
  <ul><?php foreach ($log as $line) { echo '<li>' . h($line) . '</li>'; } ?></ul>
  <p>Open the app, create the first account, and that account becomes the admin.</p>
<?php else: ?>
  <h1>nutriplaneg AI - installer</h1>
  <p>Writes the configuration file and imports the database schema. This runs once.</p>
  <?php if ($error !== ''): ?><div class="err"><?php echo h($error); ?></div><?php endif; ?>
  <form method="post">
    <input type="hidden" name="token" value="<?php echo h($given); ?>">
    <label>MySQL host</label>
    <input name="db_host" value="<?php echo h($_POST['db_host'] ?? 'YOUR_DB_HOST'); ?>" required>
    <label>Database name</label>
    <input name="db_name" value="<?php echo h($_POST['db_name'] ?? 'YOUR_DB_NAME'); ?>" required>
    <label>Database user</label>
    <input name="db_user" value="<?php echo h($_POST['db_user'] ?? 'YOUR_DB_USER'); ?>" required>
    <label>Database password</label>
    <input name="db_pass" type="password" required>
    <label>Gemini API key (optional, can be added later on the setup page)</label>
    <input name="gemini_key" type="password" placeholder="AIza...">
    <label>Gemini model</label>
    <input name="gemini_model" placeholder="gemini-2.5-flash">
    <button type="submit">Install</button>
  </form>
<?php endif; ?>
</div>
</body>
</html>
