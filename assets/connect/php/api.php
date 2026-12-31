<?php
// A small, complete server for the back office: PHP 8.1 or newer with PDO and MySQL or MariaDB, no packages.
// The page is never trusted. Who may do what, invoice numbers, prices of sent invoices and dates are decided here.
// GET  ?do=data                    everything this person may see
// POST ?do=signin|signout|save|password|reset
declare(strict_types=1);

const RIGHTS = ['reports', 'records', 'remove', 'plan', 'settings', 'staff', 'approve', 'invoices']; // the order of RIGHTS in ui.js
final class Refuse extends RuntimeException { public function __construct(public int $status, public array $say) { parent::__construct($say[0]); } }

/* ---------- Small helpers ---------- */
function config(): array { static $c; return $c ??= require __DIR__ . '/config.php'; }
function shape(): array { static $s; return $s ??= json_decode((string) file_get_contents(config()['backoffice']), true, 512, JSON_THROW_ON_ERROR); }
function db(): PDO
{
    static $db;
    if (!$db) {
        date_default_timezone_set(config()['timezone']);
        $db = new PDO(config()['dsn'], config()['user'], config()['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
        $db->exec("SET time_zone = '" . date('P') . "', sql_mode = 'STRICT_ALL_TABLES,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO'");
    }
    return $db;
}
function q(string $sql, array $v = []): PDOStatement { $s = db()->prepare($sql); $s->execute($v); return $s; }
function all(string $sql, array $v = []): array { return q($sql, $v)->fetchAll(); }
function one(string $sql, array $v = []): ?array { return q($sql, $v)->fetch() ?: null; }
function answer(array $data, int $status = 200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION); exit; }
function no(string $en, string $km, int $status = 422): never { throw new Refuse($status, [$en, $km]); }
function closed(): never { no('You may not do this.', 'អ្នកគ្មានសិទ្ធិធ្វើរឿងនេះទេ។', 403); }

/* ---------- Checking what came in ---------- */
function text(mixed $v, int $max, bool $needed = true): string { if (!is_string($v)) no('Some text is missing.', 'ខ្វះអក្សរ។'); $v = trim($v); if (($needed && $v === '') || mb_strlen($v) > $max) no('Some text is empty or too long.', 'អក្សរទទេ ឬវែងពេក។'); return $v; }
function pair(mixed $v, int $max): array { if (!is_array($v) || count($v) !== 2) no('Some text is missing.', 'ខ្វះអក្សរ។'); return [text($v[0] ?? null, $max), text($v[1] ?? null, $max)]; }
function whole(mixed $v, int $min, int $max): int { if (!is_int($v) || $v < $min || $v > $max) no('A number is not right.', 'លេខមិនត្រឹមត្រូវ។'); return $v; }
function number(mixed $v, float $min, float $max): float { if ((!is_int($v) && !is_float($v)) || $v < $min || $v > $max) no('A number is not right.', 'លេខមិនត្រឹមត្រូវ។'); return (float) $v; }
function dayOf(mixed $v): string { $d = is_string($v) ? DateTimeImmutable::createFromFormat('!Y-m-d', $v) : false; if (!$d || $d->format('Y-m-d') !== $v) no('A date is not right.', 'កាលបរិច្ឆេទមិនត្រឹមត្រូវ។'); return $v; }
function branchOf(mixed $v): ?int
{
    $n = count(shape()['branches']);
    if ($n < 2 || $v === null) return $n < 2 ? null : (me()['branch'] ?? null);
    $b = whole($v, 0, $n - 1);
    if (me()['branch'] !== null && $b !== me()['branch']) closed(); // somebody of one branch works in that branch only
    return $b;
}

/* ---------- Who is asking ---------- */
function usesPin(): bool { return (shape()['choices']['login'] ?? 1) === 3; }
function person(array $r): array { foreach (['id', 'role'] as $k) $r[$k] = (int) $r[$k]; $r['branch'] = $r['branch'] === null || count(shape()['branches']) < 2 ? null : (int) $r['branch']; return $r; }
function mark(array $p): string { return hash('sha256', $p['pass_hash'] . '|' . $p['pin_hash']); } // changes with the password, so old sessions end
function me(bool $needed = true): ?array
{
    static $me = false;
    if ($me === false) {
        $r = isset($_SESSION['staff']) ? one('SELECT * FROM bo_staff WHERE id = ? AND active = 1', [$_SESSION['staff']]) : null;
        $me = $r && hash_equals(mark($r), (string) ($_SESSION['mark'] ?? '')) ? person($r) : null;
    }
    if (!$me && $needed) no('Please sign in again.', 'សូមចូលម្ដងទៀត។', 401);
    return $me;
}
function rights(): array { static $can; if (!$can) { $r = one("SELECT value FROM bo_settings WHERE name = 'can'"); $can = $r ? json_decode($r['value'], true) : array_map(fn ($k) => [1, ...shape()['rights'][$k]], RIGHTS); } return $can; }
function may(string $right): bool { $role = me()['role']; return $role === 0 || !empty(rights()[array_search($right, RIGHTS, true)][$role]); }
function need(string $right): void { if (!may($right)) closed(); }
function colleague(int $id): array { $r = one('SELECT * FROM bo_staff WHERE id = ?', [$id]) ?? no('This person is not here any more.', 'រកមិនឃើញបុគ្គលិកនេះទេ។'); $p = person($r); if (me()['branch'] !== null && $p['branch'] !== null && $p['branch'] !== me()['branch']) closed(); return $p; }
// Whose account may I change: only somebody below me, and from my own branch when I have one.
function over(array $p): void { if ($p['role'] <= me()['role'] || (me()['branch'] !== null && $p['branch'] !== me()['branch'])) closed(); }
function note(string $kind, array $what = ['', '']): void { q('INSERT INTO bo_log (staff_id, kind, what, what_km) VALUES (?, ?, ?, ?)', [me()['id'], $kind, mb_substr($what[0], 0, 200), mb_substr($what[1], 0, 200)]); }

function newSecret(int $id): array
{
    $pin = usesPin(); $secret = ''; $from = $pin ? '0123456789' : 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // without letters that look alike
    for ($i = 0; $i < ($pin ? 4 : 14); $i++) $secret .= $from[random_int(0, strlen($from) - 1)];
    // The part that is not used gets a hash nobody knows.
    q('UPDATE bo_staff SET pass_hash = ?, pin_hash = ? WHERE id = ?', [password_hash($pin ? bin2hex(random_bytes(24)) : $secret, PASSWORD_DEFAULT), $pin ? password_hash($secret, PASSWORD_DEFAULT) : null, $id]);
    return ['title' => $pin ? ['The new PIN', 'លេខ PIN ថ្មី'] : ['The new password', 'ពាក្យសម្ងាត់ថ្មី'], 'text' => ['Write it down now and give it to this person only. It is not shown again.', 'សូមកត់ទុកឥឡូវ ហើយប្រាប់តែបុគ្គលិកនេះ។ វាមិនបង្ហាញម្ដងទៀតទេ។'], 'secret' => $secret];
}
// Five wrong tries close the name for a minute, then longer each time, up to 15 minutes. One device may be wrong 20 times.
function tries(string $id, int $free, ?bool $right = null): void
{
    if ($right === null) { $r = one('SELECT locked_until FROM bo_tries WHERE id = ? AND locked_until > NOW()', [$id]); if ($r) no('Too many tries. Wait a little.', 'សាកច្រើនដងពេក។ សូមរង់ចាំបន្តិច។', 429); return; }
    if ($right) { q('DELETE FROM bo_tries WHERE id = ?', [$id]); return; }
    q('INSERT INTO bo_tries (id, fails, last_at) VALUES (?, 1, NOW()) ON DUPLICATE KEY UPDATE fails = IF(last_at < NOW() - INTERVAL 1 DAY, 1, fails + 1), last_at = NOW()', [$id]);
    $n = (int) one('SELECT fails FROM bo_tries WHERE id = ?', [$id])['fails'];
    if ($n % $free === 0) q('UPDATE bo_tries SET locked_until = NOW() + INTERVAL ? SECOND WHERE id = ?', [min(900, 60 * 2 ** min(10, intdiv($n, $free) - 1)), $id]);
}
function signIn(array $in): array
{
    $pin = usesPin() && isset($in['pin']); $device = 'ip:' . ($_SERVER['REMOTE_ADDR'] ?? '');
    $r = $pin ? one('SELECT * FROM bo_staff WHERE id = ?', [whole($in['who'] ?? null, 0, PHP_INT_MAX)]) : one('SELECT * FROM bo_staff WHERE login = ?', [text($in['user'] ?? null, 100)]);
    $name = 'name:' . ($r ? $r['id'] : mb_substr(hash('sha256', (string) ($in['user'] ?? '')), 0, 40)); $secret = text($in[$pin ? 'pin' : 'pass'] ?? null, 200);
    one('SELECT GET_LOCK(?, 10)', [$name]); // many tries at the same moment wait in line, so none is missed
    tries($device, 20); tries($name, 5);
    // The same work for a name that does not exist, so the answer does not tell which names do.
    $right = password_verify($secret, $r[$pin ? 'pin_hash' : 'pass_hash'] ?? '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG') && $r && $r['active'];
    tries($name, 5, $right); if (!$right) { tries($device, 20, false); no($pin ? 'That PIN is not right.' : 'The username or password is not right.', $pin ? 'លេខ PIN មិនត្រឹមត្រូវ។' : 'ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។', 422); }
    session_regenerate_id(true);
    $_SESSION = ['staff' => (int) $r['id'], 'mark' => mark($r), 'token' => bin2hex(random_bytes(24))];
    q('UPDATE bo_staff SET seen_at = NOW() WHERE id = ?', [$r['id']]); q("INSERT INTO bo_log (staff_id, kind) VALUES (?, 'login')", [$r['id']]);
    return ['ok' => true, 'token' => $_SESSION['token']];
}

/* ---------- Everything this person may see ---------- */
function data(): array
{
    $me = me(); $mine = $me['branch']; $at = fn (?string $v) => $v ? (new DateTimeImmutable($v))->format('c') : null;
    $where = $mine === null ? ['1 = 1', []] : ['(branch = ? OR branch IS NULL)', [$mine]]; $crew = $mine === null ? ['1 = 1', []] : ['(s.branch = ? OR s.branch IS NULL)', [$mine]];
    q('UPDATE bo_staff SET seen_at = NOW() WHERE id = ? AND (seen_at IS NULL OR seen_at < NOW() - INTERVAL 1 MINUTE)', [$me['id']]);
    $months = []; $first = date('Y-m-01', strtotime('first day of -5 month'));
    foreach (all('SELECT record_id, month, number FROM bo_record_months WHERE month >= ?', [$first]) as $m) $months[$m['record_id']][substr($m['month'], 0, 7)] = (int) $m['number'];
    $keys = array_map(fn ($i) => date('Y-m', strtotime("first day of -$i month")), [5, 4, 3, 2, 1, 0]);
    $rows = array_map(fn ($r) => ['id' => (int) $r['id'], 'code' => shape()['words']['code'] . '-' . (100 + $r['id']), 'name' => [$r['name'], $r['name_km']], 'cat' => (int) $r['category'], 'amount' => $r['amount_cents'] / 100, 'num' => (int) $r['number'], 'status' => (int) $r['status'], 'note' => $r['note'], 'at' => substr($r['created_at'], 0, 10), 'hist' => array_map(fn ($k) => $months[$r['id']][$k] ?? 0, $keys)], all('SELECT * FROM bo_records WHERE deleted_at IS NULL ORDER BY id'));
    $out = ['token' => $_SESSION['token'], 'me' => $me['id'], 'rows' => $rows, 'can' => rights(), 'info' => json_decode(one("SELECT value FROM bo_settings WHERE name = 'info'")['value'] ?? 'null', true) ?? shape()['info']];
    // Names are needed next to shifts and tasks. The username is only for whoever manages staff.
    $out['team'] = array_map(function ($r) use ($at) { $p = person($r); return ['id' => $p['id'], 'name' => [$r['name'], $r['name_km']], 'role' => $p['role'], 'branch' => $p['branch'], 'on' => (bool) $r['active'], 'seen' => $r['seen_at'] && may('staff') ? max(0, intdiv(time() - strtotime($r['seen_at']), 300) * 5) : 0] + (may('staff') ? ['login' => $r['login']] : []); }, all('SELECT * FROM bo_staff ORDER BY role, id'));
    $tasks = may('plan') ? all("SELECT * FROM bo_tasks WHERE {$where[0]} OR staff_id = ? ORDER BY pos, id", [...$where[1], $me['id']]) : all('SELECT * FROM bo_tasks WHERE staff_id = ? ORDER BY pos, id', [$me['id']]);
    $out['tasks'] = array_map(fn ($r) => ['id' => (int) $r['id'], 'text' => [$r['text'], $r['text_km']], 'who' => (int) $r['staff_id'], 'branch' => $r['branch'] === null ? null : (int) $r['branch'], 'due' => $r['due'], 'col' => (int) $r['col'], 'note' => $r['note']], $tasks);
    $monday = date('Y-m-d', strtotime('monday this week -7 days'));
    $out['shifts'] = array_map(fn ($r) => ['id' => (int) $r['id'], 'who' => (int) $r['staff_id'], 'date' => $r['day'], 'from' => (int) $r['from_hour'], 'to' => (int) $r['to_hour']], all("SELECT x.* FROM bo_shifts x JOIN bo_staff s ON s.id = x.staff_id WHERE x.day >= ? AND x.day < ? + INTERVAL 21 DAY AND {$crew[0]} ORDER BY x.day, x.from_hour", [$monday, $monday, ...$crew[1]]));
    if (may('invoices')) {
        $lines = []; foreach (all('SELECT * FROM bo_invoice_lines ORDER BY invoice_id, pos') as $l) $lines[$l['invoice_id']][] = ['text' => [$l['text'], $l['text_km']], 'n' => (float) $l['qty'], 'price' => (int) $l['price_cents']];
        $out['bills'] = array_map(fn ($r) => ['id' => (int) $r['id'], 'code' => shape()['bill'] . $r['number'], 'who' => [$r['customer'], $r['customer_km']], 'branch' => $r['branch'] === null ? null : (int) $r['branch'], 'at' => $r['at'], 'due' => $r['due'], 'tax' => (float) $r['tax'], 'paid' => $r['paid'], 'lines' => $lines[$r['id']] ?? []], all("SELECT * FROM bo_invoices WHERE {$where[0]} ORDER BY number DESC", $where[1]));
    }
    $asks = may('approve') ? all("SELECT x.*, s.branch FROM bo_requests x JOIN bo_staff s ON s.id = x.staff_id WHERE {$crew[0]} ORDER BY x.at DESC LIMIT 300", $crew[1]) : all('SELECT x.*, s.branch FROM bo_requests x JOIN bo_staff s ON s.id = x.staff_id WHERE x.staff_id = ? ORDER BY x.at DESC LIMIT 100', [$me['id']]);
    $out['asks'] = array_map(fn ($r) => ['id' => (int) $r['id'], 'who' => (int) $r['staff_id'], 'branch' => $r['branch'] === null ? null : (int) $r['branch'], 'kind' => $r['kind'], 'v' => $r['kind'] === 'leave' ? [$r['from_day'], $r['to_day']] : (float) $r['value'], 'why' => [$r['why'], $r['why']], 'at' => $at($r['at']), 'state' => (int) $r['state'], 'by' => $r['answered_by'] === null ? null : (int) $r['answered_by'], 'when' => $at($r['answered_at']), 'answer' => $r['answer'] === null ? null : [$r['answer'], $r['answer']]], $asks);
    if (may('reports')) {
        $n = count(shape()['categories']); $days = [];
        foreach (all("SELECT * FROM bo_income WHERE day > CURDATE() - INTERVAL 762 DAY AND day <= CURDATE() AND {$where[0]} ORDER BY day", $where[1]) as $r) { $d = &$days[$r['day'] . '/' . $r['branch']]; $d ??= ['date' => $r['day'], 'branch' => (int) $r['branch'], 'cats' => array_fill(0, $n, 0), 'n' => 0]; if ($r['category'] < $n) $d['cats'][$r['category']] = $r['cents'] / 100; $d['n'] += (int) $r['count']; unset($d); }
        $out['days'] = array_values($days);
    }
    $log = may('settings') ? all("SELECT l.* FROM bo_log l JOIN bo_staff s ON s.id = l.staff_id WHERE {$crew[0]} ORDER BY l.id DESC LIMIT 300", $crew[1]) : all('SELECT * FROM bo_log WHERE staff_id = ? ORDER BY id DESC LIMIT 30', [$me['id']]);
    $out['log'] = array_map(fn ($r) => ['at' => $at($r['at']), 'who' => (int) $r['staff_id'], 'kind' => $r['kind'], 'what' => [$r['what'], $r['what_km']]], $log);
    return $out;
}

/* ---------- Saving: all changes of one package, or none ---------- */
function columns(array $data, array $map): array { $out = []; foreach ($data as $k => $v) { if (!isset($map[$k])) no('Something unknown was sent.', 'មានទិន្នន័យដែលមិនស្គាល់។'); $out += $map[$k]($v); } return $out; }
function insert(string $table, array $v): int { q("INSERT INTO $table (" . implode(', ', array_keys($v)) . ') VALUES (' . implode(', ', array_fill(0, count($v), '?')) . ')', array_values($v)); return (int) db()->lastInsertId(); }
function update(string $table, int $id, array $v): void { if ($v) q("UPDATE $table SET " . implode(', ', array_map(fn ($k) => "$k = ?", array_keys($v))) . ' WHERE id = ?', [...array_values($v), $id]); }
function complete(array $v, array $keys): array { foreach ($keys as $k) if (!array_key_exists($k, $v)) no('Something is missing.', 'ខ្វះទិន្នន័យ។'); return $v; }
function locked(string $table, int $id): array { return one("SELECT * FROM $table WHERE id = ? FOR UPDATE", [$id]) ?? no('Somebody else removed it.', 'មានគេលុបវារួចហើយ។', 409); }

function saveRows(string $do, int $id, array $d): ?int
{
    if ($do === 'remove') { need('remove'); $r = locked('bo_records', $id); update('bo_records', $id, ['deleted_at' => date('Y-m-d H:i:s')]); note('delete', [$r['name'], $r['name_km']]); return null; }
    need('records');
    $v = columns($d, ['name' => fn ($x) => array_combine(['name', 'name_km'], pair($x, 150)), 'cat' => fn ($x) => ['category' => whole($x, 0, count(shape()['categories']) - 1)], 'amount' => fn ($x) => ['amount_cents' => (int) round(number($x, 0, 1e10) * 100)], 'num' => fn ($x) => ['number' => whole($x, 0, (shape()['words']['unit'] ?? '') === '%' ? 100 : 2000000000)], 'status' => fn ($x) => ['status' => whole($x, 0, count(shape()['statuses']) - 1)], 'note' => fn ($x) => ['note' => text($x, 1000, false)]]);
    if ($do === 'change') { $r = locked('bo_records', $id); update('bo_records', $id, $v); note(array_keys($d) === ['status'] ? 'status' : 'edit', [$v['name'] ?? $r['name'], $v['name_km'] ?? $r['name_km']]); return null; }
    complete($v, ['name', 'category', 'amount_cents', 'number', 'status']);
    // "Undo" after deleting: the same record comes back under its own number.
    if ($id > 0 && one('SELECT id FROM bo_records WHERE id = ? AND deleted_at IS NOT NULL', [$id])) { need('remove'); update('bo_records', $id, $v + ['deleted_at' => null]); note('add', [$v['name'], $v['name_km']]); return $id; }
    $new = insert('bo_records', $v); $GLOBALS['added'] = ($GLOBALS['added'] ?? 0) + 1; if ($GLOBALS['added'] <= 3) note('add', [$v['name'], $v['name_km']]);
    return $new;
}
function saveTasks(string $do, int $id, array $d): ?int
{
    $r = $do === 'add' ? null : locked('bo_tasks', $id);
    if (!may('plan')) { if (!$r || $do !== 'change' || (int) $r['staff_id'] !== me()['id'] || array_diff(array_keys($d), ['col', 'pos'])) closed(); } // others only move their own
    elseif ($r && me()['branch'] !== null && $r['branch'] !== null && (int) $r['branch'] !== me()['branch'] && (int) $r['staff_id'] !== me()['id']) closed();
    if ($do === 'remove') { q('DELETE FROM bo_tasks WHERE id = ?', [$id]); note('task', [$r['text'], $r['text_km']]); return null; }
    $v = columns($d, ['text' => fn ($x) => array_combine(['text', 'text_km'], pair($x, 200)), 'who' => fn ($x) => ['staff_id' => colleague(whole($x, 1, PHP_INT_MAX))['id']], 'branch' => fn ($x) => ['branch' => branchOf($x)], 'due' => fn ($x) => ['due' => dayOf($x)], 'col' => fn ($x) => ['col' => whole($x, 0, 2)], 'note' => fn ($x) => ['note' => text($x, 1000, false)], 'pos' => fn ($x) => ['pos' => whole($x, 0, 1000000)]]);
    if ($do === 'add') { complete($v, ['text', 'staff_id', 'due', 'col']); note('task', [$v['text'], $v['text_km']]); return insert('bo_tasks', $v); }
    update('bo_tasks', $id, $v); if (array_keys($d) !== ['pos']) note('task', [$r['text'], $r['text_km']]);
    return null;
}
function saveBills(string $do, int $id, array $d): ?array
{
    need('invoices');
    if ($do === 'change') { // a sent invoice is never rewritten: only paid or not
        if (array_keys($d) !== ['paid']) no('An invoice cannot be changed. Make a new one.', 'វិក្កយបត្រមិនអាចកែបានទេ។ សូមធ្វើថ្មី។');
        $r = locked('bo_invoices', $id); branchOf($r['branch'] === null ? null : (int) $r['branch']); $paid = $d['paid'] === null ? null : dayOf($d['paid']);
        update('bo_invoices', $id, ['paid' => $paid]); note('invoice', array_fill(0, 2, shape()['bill'] . $r['number'])); return null;
    }
    if ($do !== 'add') no('An invoice cannot be deleted.', 'វិក្កយបត្រមិនអាចលុបបានទេ។');
    $who = pair($d['who'] ?? null, 150); $lines = $d['lines'] ?? null; if (!is_array($lines) || !$lines || count($lines) > 100 || ($d['paid'] ?? null) !== null) no('The invoice has no lines.', 'វិក្កយបត្រគ្មានជួរ។');
    $due = dayOf($d['due'] ?? null); if ($due < date('Y-m-d')) no('The date to pay is in the past.', 'ថ្ងៃបង់ប្រាក់កន្លងហើយ។');
    $number = (int) one("SELECT value FROM bo_settings WHERE name = 'invoice_number' FOR UPDATE")['value'] + 1; // the next person waits here. setup.php made the counter
    q("UPDATE bo_settings SET value = ? WHERE name = 'invoice_number'", [(string) $number]);
    $new = insert('bo_invoices', ['number' => $number, 'customer' => $who[0], 'customer_km' => $who[1], 'branch' => branchOf($d['branch'] ?? null), 'at' => date('Y-m-d'), 'due' => $due, 'tax' => shape()['tax'], 'staff_id' => me()['id']]);
    foreach (array_values($lines) as $i => $l) { if (!is_array($l)) no('A line is not right.', 'ជួរមួយមិនត្រឹមត្រូវ។'); [$en, $km] = pair($l['text'] ?? null, 200); q('INSERT INTO bo_invoice_lines (invoice_id, pos, text, text_km, qty, price_cents) VALUES (?, ?, ?, ?, ?, ?)', [$new, $i, $en, $km, number($l['n'] ?? null, 0.001, 1e6), whole($l['price'] ?? null, 0, 1000000000000)]); }
    note('invoice', array_fill(0, 2, shape()['bill'] . $number));
    return ['id' => $new, 'code' => shape()['bill'] . $number];
}
function saveAsks(string $do, int $id, array $d): ?int
{
    $kinds = ['leave' => ['Leave', 'ច្បាប់ឈប់'], 'discount' => ['Discount', 'បញ្ចុះតម្លៃ'], 'purchase' => ['Purchase', 'ទិញរបស់']];
    if ($do === 'add') { // always in the name of the person who is signed in, always waiting
        $kind = $d['kind'] ?? ''; if (!is_string($kind) || !isset($kinds[$kind])) no('Choose what you need.', 'សូមជ្រើសអ្វីដែលត្រូវការ។');
        $v = ['staff_id' => me()['id'], 'kind' => $kind, 'why' => pair($d['why'] ?? null, 500)[0]];
        if ($kind === 'leave') { $v += ['from_day' => dayOf($d['v'][0] ?? null), 'to_day' => dayOf($d['v'][1] ?? null)]; if ($v['from_day'] < date('Y-m-d') || $v['to_day'] < $v['from_day']) no('The dates are not right.', 'កាលបរិច្ឆេទមិនត្រឹមត្រូវ។'); } else $v['value'] = number($d['v'] ?? null, 0.01, $kind === 'discount' ? 100 : 1e9);
        note('request', $kinds[$kind]); return insert('bo_requests', $v);
    }
    $r = locked('bo_requests', $id); $own = (int) $r['staff_id'] === me()['id'];
    if ($do === 'remove') { if (!$own || $r['state']) closed(); q('DELETE FROM bo_requests WHERE id = ?', [$id]); return null; }
    need('approve'); colleague((int) $r['staff_id']); if ($own || array_diff(array_keys($d), ['state', 'answer'])) closed(); // nobody answers their own request
    $state = whole($d['state'] ?? null, 0, 2);
    if ($state === 0) { if ((int) $r['answered_by'] !== me()['id'] || strtotime($r['answered_at']) < time() - 600) closed(); update('bo_requests', $id, ['state' => 0, 'answered_by' => null, 'answered_at' => null, 'answer' => null]); }
    else { if ($r['state']) no('Somebody answered it already.', 'មានគេឆ្លើយរួចហើយ។', 409); $words = isset($d['answer']) ? pair($d['answer'], 500)[0] : null; if ($state === 2 && !$words) no('Please say why.', 'សូមប្រាប់មូលហេតុ។'); update('bo_requests', $id, ['state' => $state, 'answered_by' => me()['id'], 'answered_at' => date('Y-m-d H:i:s'), 'answer' => $words]); }
    note('request', $kinds[$r['kind']]); return null;
}
function saveShifts(string $do, int $id, array $d): ?int
{
    need('plan'); $r = $do === 'add' ? [] : locked('bo_shifts', $id); if ($r) colleague((int) $r['staff_id']);
    if ($do === 'remove') { q('DELETE FROM bo_shifts WHERE id = ?', [$id]); note('schedule'); return null; }
    $v = columns($d, ['who' => fn ($x) => ['staff_id' => colleague(whole($x, 1, PHP_INT_MAX))['id']], 'date' => fn ($x) => ['day' => dayOf($x)], 'from' => fn ($x) => ['from_hour' => whole($x, 0, 23)], 'to' => fn ($x) => ['to_hour' => whole($x, 1, 24)]]);
    $now = complete($v + $r, ['staff_id', 'day', 'from_hour', 'to_hour']); if ($now['to_hour'] <= $now['from_hour']) no('The shift ends before it starts.', 'វេនចប់មុនពេលចាប់ផ្ដើម។');
    one('SELECT id FROM bo_staff WHERE id = ? FOR UPDATE', [$now['staff_id']]); // two people planning the same person wait for each other
    if (one('SELECT id FROM bo_shifts WHERE staff_id = ? AND day = ? AND id <> ? AND from_hour < ? AND to_hour > ?', [$now['staff_id'], $now['day'], $do === 'add' ? 0 : $id, $now['to_hour'], $now['from_hour']])) no('They already work at that time.', 'គេមានវេនម៉ោងនោះរួចហើយ។', 409);
    note('schedule'); if ($do === 'add') return insert('bo_shifts', $v); update('bo_shifts', $id, $v); return null;
}
function saveTeam(string $do, int $id, array $d): ?int
{
    need('staff'); if ($do === 'remove') no('Switch the account off instead.', 'សូមបិទគណនីជំនួសវិញ។');
    // Nobody can make or change somebody of their own level or above.
    $below = fn (int $role) => $role > me()['role'] ? $role : closed(); if ($do === 'change') over(colleague($id));
    $v = columns($d, ['name' => fn ($x) => array_combine(['name', 'name_km'], pair($x, 100)), 'role' => fn ($x) => ['role' => $below(whole($x, 1, count(shape()['roles']) - 1))], 'branch' => fn ($x) => ['branch' => branchOf($x)], 'on' => fn ($x) => ['active' => $x === true ? 1 : 0], 'login' => fn ($x) => ['login' => is_string($x) && preg_match('/^[a-z0-9._-]{3,40}$/i', $x) ? $x : no('The username needs 3 letters or more, without spaces.', 'ឈ្មោះអ្នកប្រើត្រូវមានយ៉ាងតិច 3 អក្សរ គ្មានដកឃ្លា។')]]);
    if (isset($v['login']) && one('SELECT id FROM bo_staff WHERE login = ? AND id <> ?', [$v['login'], $do === 'add' ? 0 : $id])) no('This username is taken.', 'ឈ្មោះអ្នកប្រើនេះមានគេប្រើហើយ។', 409);
    note('staff'); if ($do === 'change') { update('bo_staff', $id, $v); return null; }
    $new = insert('bo_staff', complete($v, ['name', 'role', 'login']) + ['pass_hash' => '-']); $GLOBALS['show'] = newSecret($new); return $new;
}
function saveInfo(array $d): void
{
    need('settings'); $time = fn ($x) => is_string($x) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $x) ? $x : ''; $mail = text($d['mail'] ?? '', 150, false);
    if ($mail !== '' && !filter_var($mail, FILTER_VALIDATE_EMAIL)) no('The email address is not right.', 'អ៊ីមែលមិនត្រឹមត្រូវ។');
    $info = ['name' => pair($d['name'] ?? null, 100), 'phone' => text($d['phone'] ?? '', 50, false), 'address' => [text($d['address'][0] ?? '', 250, false), text($d['address'][1] ?? '', 250, false)], 'mail' => $mail, 'start' => $time($d['start'] ?? ''), 'end' => $time($d['end'] ?? '')];
    q("REPLACE INTO bo_settings (name, value) VALUES ('info', ?)", [json_encode($info, JSON_UNESCAPED_UNICODE)]); note('settings');
}
function saveCan(array $d): void
{
    if (me()['role'] !== 0) closed(); $n = count(shape()['roles']); if (count($d) !== count(RIGHTS)) no('Something is missing.', 'ខ្វះទិន្នន័យ។');
    $can = array_map(fn ($r) => is_array($r) && count($r) === $n ? [1, ...array_map(fn ($x) => $x ? 1 : 0, array_slice($r, 1))] : no('Something is missing.', 'ខ្វះទិន្នន័យ។'), array_values($d));
    q("REPLACE INTO bo_settings (name, value) VALUES ('can', ?)", [json_encode($can)]); note('staff');
}
// Two people saving at the same moment can stop each other. The database then undoes one of them completely, and it is simply tried again.
function save(array $in): array
{
    for ($try = 1; ; $try++) {
        unset($GLOBALS['added'], $GLOBALS['show']);
        try { return saveOnce($in); } catch (PDOException $e) { if ($try > 4 || !in_array($e->errorInfo[1] ?? 0, [1213, 1205, 1020], true)) throw $e; usleep(random_int(5, 40) * 1000 * $try); }
    }
}
function saveOnce(array $in): array
{
    $me = me(); $key = text($in['key'] ?? null, 60); $list = $in['changes'] ?? null; if (!is_array($list) || count($list) > 3000) no('Too much at once.', 'ច្រើនពេកក្នុងពេលតែមួយ។');
    db()->beginTransaction();
    try {
        // The key is claimed first: the same package a second time finds it and gets the first answer.
        if (!q('INSERT IGNORE INTO bo_batches (id, staff_id, answer) VALUES (?, ?, ?)', [$key, $me['id'], ''])->rowCount()) { db()->rollBack(); $old = one('SELECT answer FROM bo_batches WHERE id = ? AND staff_id = ?', [$key, $me['id']]); return json_decode($old['answer'] ?? '', true) ?: no('Please try again.', 'សូមសាកម្ដងទៀត។', 409); }
        $saved = [];
        foreach ($list as $c) {
            if (!is_array($c)) no('Something unknown was sent.', 'មានទិន្នន័យដែលមិនស្គាល់។');
            [$where, $do, $id, $d] = [$c['in'] ?? '', $c['do'] ?? '', $c['id'] ?? null, $c['data'] ?? []];
            if (!in_array($do, ['add', 'change', 'remove'], true) || !is_int($id) || !is_array($d)) no('Something unknown was sent.', 'មានទិន្នន័យដែលមិនស្គាល់។');
            $new = match ($where) { 'rows' => saveRows($do, $id, $d), 'tasks' => saveTasks($do, $id, $d), 'bills' => saveBills($do, $id, $d), 'asks' => saveAsks($do, $id, $d), 'shifts' => saveShifts($do, $id, $d), 'team' => saveTeam($do, $id, $d), 'info' => saveInfo($d), 'can' => saveCan($d), default => no('Something unknown was sent.', 'មានទិន្នន័យដែលមិនស្គាល់។') };
            if ($do === 'add') $saved[] = ['in' => $where, 'was' => $id] + (is_array($new) ? $new : ['id' => $new] + ($where === 'rows' ? ['code' => shape()['words']['code'] . '-' . (100 + $new)] : []));
        }
        if (($GLOBALS['added'] ?? 0) > 3) note('import', ["{$GLOBALS['added']} records", "{$GLOBALS['added']} ទិន្នន័យ"]);
        $answer = ['ok' => true, 'saved' => $saved];
        q('UPDATE bo_batches SET answer = ? WHERE id = ?', [json_encode($answer, JSON_UNESCAPED_UNICODE), $key]); // a first password is never kept here
        q('DELETE FROM bo_batches WHERE at < NOW() - INTERVAL 2 DAY');
        db()->commit();
        return $answer + (isset($GLOBALS['show']) ? ['show' => $GLOBALS['show']] : []);
    } catch (Throwable $e) { if (db()->inTransaction()) db()->rollBack(); throw $e; }
}
function password(array $in): array
{
    $me = me(); $pin = usesPin(); tries("name:{$me['id']}", 5);
    $right = password_verify(text($in['old'] ?? null, 200), $me[$pin ? 'pin_hash' : 'pass_hash'] ?? ''); tries("name:{$me['id']}", 5, $right); if (!$right) no($pin ? 'The PIN now is not right.' : 'The password now is not right.', $pin ? 'លេខ PIN បច្ចុប្បន្នមិនត្រឹមត្រូវ។' : 'ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវ។');
    $new = is_string($in['new'] ?? null) ? $in['new'] : ''; if ($pin ? !preg_match('/^\d{4}$/', $new) : mb_strlen($new) < 10 || strlen($new) > 72) no($pin ? 'The PIN needs 4 digits.' : 'The password needs 10 to 72 letters.', $pin ? 'លេខ PIN ត្រូវមាន 4 ខ្ទង់។' : 'ពាក្យសម្ងាត់ត្រូវមាន 10 ដល់ 72 តួ។');
    update('bo_staff', $me['id'], [$pin ? 'pin_hash' : 'pass_hash' => password_hash($new, PASSWORD_DEFAULT)]); $_SESSION['mark'] = mark(one('SELECT * FROM bo_staff WHERE id = ?', [$me['id']])); note('staff');
    return ['ok' => true];
}
function resetOf(array $in): array { need('staff'); $p = colleague(whole($in['id'] ?? null, 1, PHP_INT_MAX)); over($p); $show = newSecret($p['id']); note('staff'); return ['ok' => true, 'show' => $show]; }

/* ---------- One request ---------- */
if (defined('BO_NO_ANSWER')) return;
ini_set('display_errors', '0'); // errors go to the log, never to the page
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
try {
    $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off';
    session_name('backoffice'); session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax', 'cookie_secure' => $https, 'use_strict_mode' => true, 'cookie_path' => '/']);
    $_SESSION['token'] ??= bin2hex(random_bytes(24)); $do = $_GET['do'] ?? ''; $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    if (!$post) {
        if ($do !== 'data') no('Not found.', 'រកមិនឃើញ។', 404);
        // Before signing in: the token, the name of the business and, only for the PIN page, the names to choose from.
        if (!me(false)) { $info = one("SELECT value FROM bo_settings WHERE name = 'info'"); answer(['token' => $_SESSION['token'], 'info' => $info ? json_decode($info['value'], true) : shape()['info'], 'faces' => usesPin() ? array_map(fn ($r) => ['id' => (int) $r['id'], 'name' => [$r['name'], $r['name_km']], 'role' => (int) $r['role'], 'branch' => null, 'on' => true], all('SELECT id, name, name_km, role FROM bo_staff WHERE active = 1 ORDER BY role, id')) : []], 401); }
        answer(data());
    }
    if (!hash_equals($_SESSION['token'], (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) no('The page is too old. Please load it again.', 'ទំព័រចាស់ពេក។ សូមបើកវាម្ដងទៀត។', 419);
    $in = json_decode((string) file_get_contents('php://input'), true); if (!is_array($in)) no('Something unknown was sent.', 'មានទិន្នន័យដែលមិនស្គាល់។', 400);
    if ($do === 'signout') { $_SESSION = []; session_regenerate_id(true); answer(['ok' => true]); }
    answer(match ($do) { 'signin' => signIn($in), 'save' => save($in), 'password' => password($in), 'reset' => resetOf($in), default => no('Not found.', 'រកមិនឃើញ។', 404) });
} catch (Refuse $e) {
    answer(['say' => $e->say], $e->status);
} catch (Throwable $e) {
    error_log('back office: ' . $e); // the details stay on the server
    answer(['say' => ['Something went wrong on the server.', 'មានបញ្ហានៅលើម៉ាស៊ីនមេ។']], 500);
}
