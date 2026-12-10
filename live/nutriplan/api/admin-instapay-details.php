<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('POST');

$in = np_body();
$address = substr(trim((string) ($in['address'] ?? '')), 0, 190);
$mobile = substr(trim((string) ($in['mobileNumber'] ?? '')), 0, 40);
$accountName = substr(trim((string) ($in['accountName'] ?? '')), 0, 190);
if ($address === '') {
    np_fail('InstaPay address is required.');
}

np_set_setting('instapay_address', $address);
np_set_setting('instapay_mobile', $mobile);
np_set_setting('instapay_account_name', $accountName);

np_json(['success' => true, 'message' => 'InstaPay details updated.']);
