<?php
// Makes the tables and the first account, from the command line only:
//   php setup.php owner <username> "<name>"     the first owner; prints the password once
//   php setup.php reset <username>              a new password for somebody who forgot it
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('BO_NO_ANSWER', true);
require __DIR__ . '/api.php';

[$what, $login, $name] = [$argv[1] ?? '', $argv[2] ?? '', $argv[3] ?? ''];
if (!in_array($what, ['owner', 'reset'], true) || !preg_match('/^[a-z0-9._-]{3,40}$/i', $login)) { exit("Use: php setup.php owner <username> \"<name>\"\n     php setup.php reset <username>\n"); }
$sql = preg_replace('/--.*$/m', '', (string) file_get_contents(__DIR__ . '/schema.sql'));
foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) { db()->exec($statement); }

q("INSERT IGNORE INTO bo_settings (name, value) VALUES ('invoice_number', '1000')"); // the first invoice gets the number after this one
if ($what === 'owner') {
    if (one('SELECT id FROM bo_staff WHERE role = 0')) { exit("There is an owner already. Use: php setup.php reset <username>\n"); }
    if (trim($name) === '') { exit("Please give a name too.\n"); }
    q('INSERT INTO bo_staff (name, name_km, login, pass_hash, role) VALUES (?, ?, ?, ?, 0)', [$name, $name, $login, '-']);
    q('INSERT IGNORE INTO bo_settings (name, value) VALUES (?, ?)', ['info', json_encode(shape()['info'], JSON_UNESCAPED_UNICODE)]);
}
$person = one('SELECT * FROM bo_staff WHERE login = ?', [$login]);
if (!$person) { exit("Nobody has the username $login.\n"); }
$secret = newSecret((int) $person['id']);
echo ($secret['title'][0] . "\nUsername: $login\n" . (usesPin() ? 'PIN: ' : 'Password: ') . $secret['secret'] . "\nIt is shown only now. Change it after signing in.\n");
