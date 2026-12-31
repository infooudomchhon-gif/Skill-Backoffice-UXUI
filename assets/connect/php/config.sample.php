<?php
// Copy to config.php and fill in. Never put config.php in Git, and keep the web server from showing this folder's files (PHP files run, so they are safe).
return [
    'dsn' => 'mysql:host=127.0.0.1;dbname=my_backoffice;charset=utf8mb4',
    'user' => 'my_user',
    'password' => '',
    // The same file the pages were built from: roles, rights, branches, categories, tax and the letters before an invoice number.
    'backoffice' => __DIR__ . '/../backoffice.json',
    'timezone' => 'Asia/Phnom_Penh',
];
