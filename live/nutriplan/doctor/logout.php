<?php
require __DIR__ . '/lib.php';
np_session_start();
unset($_SESSION['user_id']);
session_regenerate_id(true);
header('Location: ' . d_url('login.php'));
exit;
