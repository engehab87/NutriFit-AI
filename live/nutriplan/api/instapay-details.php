<?php
require __DIR__ . '/db.php';
np_require_method('GET');
np_json([
    'success' => true,
    'address' => np_setting('instapay_address', 'nutriplan@instapay'),
    'mobileNumber' => np_setting('instapay_mobile', ''),
    'accountName' => np_setting('instapay_account_name', 'NutriPlan AI'),
]);
