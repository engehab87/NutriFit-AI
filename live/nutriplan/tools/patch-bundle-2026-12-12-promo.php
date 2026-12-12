<?php
// Record of the text replacements applied to the built front-end bundle
// (assets/index-NpFree7a.js) on 12 December 2026, when the default free trial
// changed from 7 days to 3 days and promo codes were added.
//
// The bundle is minified with no source map, so it is patched in place on the
// host (a copy of the original is kept next to it as index-NpFree7a.js.bak).
// Run this against the file to reproduce the same edits:
//   php tools/patch-bundle-2026-12-12-promo.php /path/to/index-NpFree7a.js
// Every replacement is an exact string literal from the bundle; the meal-plan
// "7 days" wording is deliberately left alone.

$file = $argv[1] ?? '';
if ($file === '' || !is_file($file)) {
    fwrite(STDERR, "usage: php patch-bundle-2026-12-12-promo.php <bundle.js>\n");
    exit(1);
}

$pairs = [
    // landing hero: free plan is now 3 days
    ['ابدأ مجانًا ٧ أيام', 'ابدأ مجانًا ٣ أيام'],
    ['خطة مجانية ٧ أيام', 'خطة مجانية ٣ أيام'],
    ['٧ أيام كاملة من غير كارت', '٣ أيام كاملة من غير كارت'],
    ['Start free for 7 days', 'Start free for 3 days'],
    ['Free 7-day plan', 'Free 3-day plan'],
    ['A full 7 days with no card', 'A full 3 days with no card'],
    // in-app trial state line: no fixed number, the real remaining days follow
    ['complimentary 7-day trial. You have ', 'complimentary trial. You have '],
    ['فترة تجريبية مجانية مدتها 7 أيام', 'فترة تجريبية مجانية'],
    ['Your free 7-day trial has ended for ', 'Your free trial has ended for '],
    ['انتهت الفترة التجريبية المجانية (7 أيام) لـ ', 'انتهت الفترة التجريبية المجانية لـ '],
];

$src = file_get_contents($file);
if ($src === false) {
    fwrite(STDERR, "cannot read $file\n");
    exit(1);
}
if (!is_file($file . '.bak')) {
    copy($file, $file . '.bak');
}
$changed = 0;
foreach ($pairs as $p) {
    $n = substr_count($src, $p[0]);
    printf("%-60s -> %-40s : %d\n", $p[0], $p[1], $n);
    if ($n > 0) {
        $src = str_replace($p[0], $p[1], $src);
        $changed += $n;
    }
}
if ($changed > 0) {
    file_put_contents($file, $src);
}
echo "replaced: $changed\n";
