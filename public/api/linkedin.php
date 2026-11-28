<?php
declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

const LINKEDIN_API = 'https://api.linkedin.com';
const DOMAINS = [
    'PROFILE',
    'POSITIONS',
    'EDUCATION',
    'SKILLS',
    'PROJECTS',
    'CERTIFICATIONS',
    'COURSES',
    'LANGUAGES',
    'PUBLICATIONS',
    'ORGANIZATIONS',
    'HONORS',
    'VOLUNTEERING_EXPERIENCES',
];

function loadEnvironment(string $path): array
{
    if (!is_file($path) || !is_readable($path)) {
        return [];
    }

    $values = [];
    foreach (file($path, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $values[trim($key)] = trim($value, " \t\n\r\0\x0B\"'");
    }
    return $values;
}

function environment(string $key, array $environment, string $default = ''): string
{
    return getenv($key) !== false ? (string) getenv($key) : ($environment[$key] ?? $default);
}

function respondJson(int $status, mixed $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function redirectTo(string $url): void
{
    header('Location: ' . $url, true, 302);
    exit;
}

function requestUrl(string $url, string $method = 'GET', array $headers = [], ?string $body = null): array
{
    $responseHeaders = [];
    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 40,
            CURLOPT_HEADERFUNCTION => static function ($resource, string $header) use (&$responseHeaders): int {
                $parts = explode(':', $header, 2);
                if (count($parts) === 2) {
                    $responseHeaders[strtolower(trim($parts[0]))] = trim($parts[1]);
                }
                return strlen($header);
            },
        ]);
        if ($body !== null) {
            curl_setopt($curl, CURLOPT_POSTFIELDS, $body);
        }
        $result = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $error = curl_error($curl);
        curl_close($curl);
        if ($result === false) {
            throw new RuntimeException('HTTP request failed: ' . $error);
        }
        return [$status, (string) $result];
    }

    $headers[] = 'Content-Length: ' . strlen($body ?? '');
    $context = stream_context_create(['http' => [
        'method' => $method,
        'header' => implode("\r\n", $headers),
        'content' => $body ?? '',
        'ignore_errors' => true,
        'timeout' => 40,
    ]]);
    $result = @file_get_contents($url, false, $context);
    $statusLine = $http_response_header[0] ?? 'HTTP/1.1 500';
    preg_match('/\s(\d{3})\s/', $statusLine, $matches);
    if ($result === false) {
        throw new RuntimeException('HTTP request failed');
    }
    return [(int) ($matches[1] ?? 500), $result];
}

function tokenExchange(string $code, array $config): string
{
    $body = http_build_query([
        'grant_type' => 'authorization_code',
        'code' => $code,
        'client_id' => $config['client_id'],
        'client_secret' => $config['client_secret'],
        'redirect_uri' => $config['redirect_uri'],
    ], '', '&', PHP_QUERY_RFC3986);
    [$status, $raw] = requestUrl(
        'https://www.linkedin.com/oauth/v2/accessToken',
        'POST',
        ['Content-Type: application/x-www-form-urlencoded'],
        $body,
    );
    $payload = json_decode($raw, true);
    if ($status < 200 || $status >= 300 || !is_array($payload) || empty($payload['access_token'])) {
        throw new RuntimeException('LinkedIn token exchange failed with status ' . $status);
    }
    return (string) $payload['access_token'];
}

function readDomain(string $token, string $domain): array
{
    $href = '/rest/memberSnapshotData?q=criteria&domain=' . rawurlencode($domain) . '&count=50';
    $elements = [];

    for ($page = 0; $page < 25 && $href !== ''; $page++) {
        [$status, $raw] = requestUrl(LINKEDIN_API . $href, 'GET', [
            'Authorization: Bearer ' . $token,
            'Linkedin-Version: 202312',
            'Accept: application/json',
        ]);
        if ($status === 404 || $status === 422) {
            break;
        }
        if ($status < 200 || $status >= 300) {
            throw new RuntimeException('LinkedIn snapshot failed with status ' . $status);
        }
        $payload = json_decode($raw, true);
        if (!is_array($payload)) {
            throw new RuntimeException('Invalid LinkedIn snapshot response');
        }
        foreach (($payload['elements'] ?? []) as $element) {
            $elements[] = $element;
        }
        $href = '';
        foreach (($payload['paging']['links'] ?? []) as $link) {
            if (($link['rel'] ?? '') === 'next') {
                $href = (string) ($link['href'] ?? '');
                break;
            }
        }
    }
    return $elements;
}

function textValue(array $record, array $keys): string
{
    foreach ($keys as $key) {
        $value = trim((string) ($record[$key] ?? ''));
        if ($value !== '') {
            return $value;
        }
    }
    return '';
}

function recordsFor(array $snapshots, string $domain): array
{
    $records = [];
    foreach ($snapshots as $snapshot) {
        if (($snapshot['snapshotDomain'] ?? '') !== $domain) {
            continue;
        }
        foreach (($snapshot['snapshotData'] ?? []) as $record) {
            if (is_array($record)) {
                $records[] = $record;
            }
        }
    }
    return $records;
}

function escapeHtml(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

function dateRange(array $record): string
{
    $start = textValue($record, ['Started On', 'Start Date', 'From Date', 'Start Month Year']);
    $end = textValue($record, ['Finished On', 'End Date', 'To Date', 'End Month Year', 'End']);
    return implode(' – ', array_values(array_filter([$start, $end])));
}

function appendSection(array &$sections, string $title, array $records, callable $render): void
{
    $body = implode('', array_values(array_filter(array_map($render, $records))));
    if ($body !== '') {
        $sections[] = [
            'id' => 'linkedin-' . strtolower(str_replace(' ', '-', $title)) . '-' . bin2hex(random_bytes(4)),
            'title' => $title,
            'body' => $body,
        ];
    }
}

function normalizeCandidate(array $snapshots): array
{
    $profileRecords = recordsFor($snapshots, 'PROFILE');
    $profile = $profileRecords[0] ?? [];
    $name = trim(textValue($profile, ['First Name', 'Given Name']) . ' ' . textValue($profile, ['Last Name', 'Family Name']));
    $title = textValue($profile, ['Headline', 'Localized Headline']);
    $sections = [];
    $warnings = [];

    $summary = textValue($profile, ['Summary', 'Description']);
    if ($summary !== '') {
        $sections[] = [
            'id' => 'linkedin-summary-' . bin2hex(random_bytes(4)),
            'title' => 'Summary',
            'body' => '<p>' . nl2br(escapeHtml($summary), false) . '</p>',
        ];
    }

    function candidateItemCount(array $candidate): int
    {
        return count($candidate['skills'] ?? [])
            + count($candidate['links'] ?? [])
            + count($candidate['sections'] ?? [])
            + (!empty($candidate['header']['name']) || !empty($candidate['header']['title']) ? 1 : 0);
    }

    appendSection($sections, 'Experience', recordsFor($snapshots, 'POSITIONS'), static function (array $record): string {
        $role = textValue($record, ['Title', 'Position', 'Role']);
        $company = textValue($record, ['Company Name', 'Company', 'Organization Name']);
        if ($role === '' && $company === '') {
            return '';
        }
        $heading = $role !== '' && $company !== '' ? $role . ', ' . $company : ($role ?: $company);
        $meta = implode(' · ', array_values(array_filter([dateRange($record), textValue($record, ['Location'])])));
        $description = textValue($record, ['Description']);
        return '<p><strong>' . escapeHtml($heading) . '</strong>'
            . ($meta !== '' ? '<br><em>' . escapeHtml($meta) . '</em>' : '')
            . ($description !== '' ? '<br>' . nl2br(escapeHtml($description), false) : '')
            . '</p>';
    });

    $mappings = [
        ['Education', 'EDUCATION', ['Degree Name', 'Degree', 'School Name', 'School', 'Field of Study']],
        ['Projects', 'PROJECTS', ['Title', 'Name', 'Project Name']],
        ['Certifications', 'CERTIFICATIONS', ['Name', 'Title', 'Certification Name']],
        ['Publications', 'PUBLICATIONS', ['Name', 'Title', 'Publication Title']],
        ['Courses', 'COURSES', ['Name', 'Title', 'Course Name']],
        ['Organizations', 'ORGANIZATIONS', ['Name', 'Organization Name']],
        ['Honors', 'HONORS', ['Title', 'Name']],
        ['Volunteering', 'VOLUNTEERING_EXPERIENCES', ['Role', 'Title', 'Organization Name']],
    ];
    foreach ($mappings as [$sectionTitle, $domain, $keys]) {
        appendSection($sections, $sectionTitle, recordsFor($snapshots, $domain), static function (array $record) use ($keys): string {
            $label = textValue($record, $keys);
            $description = textValue($record, ['Description', 'Activities and Societies', 'Field Of Study', 'Field of Study']);
            if ($label === '' && $description === '') {
                return '';
            }
            $dates = dateRange($record);
            return '<p><strong>' . escapeHtml($label) . '</strong>'
                . ($dates !== '' ? '<br><em>' . escapeHtml($dates) . '</em>' : '')
                . ($description !== '' ? '<br>' . nl2br(escapeHtml($description), false) : '')
                . '</p>';
        });
    }

    $languageItems = [];
    foreach (recordsFor($snapshots, 'LANGUAGES') as $record) {
        $language = textValue($record, ['Name', 'Language']);
        $proficiency = textValue($record, ['Proficiency']);
        $value = implode(': ', array_values(array_filter([$language, $proficiency])));
        if ($value !== '') {
            $languageItems[] = '<li>' . escapeHtml($value) . '</li>';
        }
    }
    if ($languageItems !== []) {
        $sections[] = [
            'id' => 'linkedin-languages-' . bin2hex(random_bytes(4)),
            'title' => 'Languages',
            'body' => '<ul>' . implode('', $languageItems) . '</ul>',
        ];
    }

    $skillNames = [];
    foreach (recordsFor($snapshots, 'SKILLS') as $record) {
        $skill = textValue($record, ['Name', 'Skill Name', 'Skill']);
        if ($skill !== '') {
            $skillNames[] = $skill;
        }
    }
    $skills = [];
    foreach (array_values(array_unique($skillNames)) as $index => $skill) {
        $skills[] = [
            'id' => 'linkedin-skill-' . $index . '-' . bin2hex(random_bytes(4)),
            'name' => $skill,
            'progress' => 50,
        ];
    }

    $links = [];
    $websites = preg_split('/[\s,;]+/', textValue($profile, ['Websites', 'Website'])) ?: [];
    $index = 0;
    foreach ($websites as $website) {
        if (!preg_match('#^https?://#i', $website)) {
            continue;
        }
        $links[] = [
            'id' => 'linkedin-link-' . $index . '-' . bin2hex(random_bytes(4)),
            'label' => $index === 0 ? 'LinkedIn profile' : 'Website ' . ($index + 1),
            'url' => $website,
        ];
        $index++;
    }

    if ($name === '' && $sections === [] && $skills === []) {
        $warnings[] = 'LinkedIn returned no CV-compatible profile fields. The snapshot may still be preparing; try again later.';
    }
    if ($skills === []) {
        $warnings[] = 'No skill entries were available in the selected LinkedIn snapshot.';
    }

    return [
        'source' => 'linkedin',
        'header' => ['name' => $name, 'title' => $title],
        'personal' => ['phone' => '', 'email' => ''],
        'skills' => $skills,
        'links' => $links,
        'facts' => [],
        'sections' => $sections,
        'warnings' => $warnings,
    ];
}

$environment = loadEnvironment(dirname(__DIR__) . '/.env');
$config = [
    'client_id' => environment('LINKEDIN_CLIENT_ID', $environment),
    'client_secret' => environment('LINKEDIN_CLIENT_SECRET', $environment),
    'redirect_uri' => environment('LINKEDIN_REDIRECT_URI', $environment, 'https://delawer.hu/freecv/api/linkedin/callback'),
    'scope' => environment('LINKEDIN_SCOPE', $environment, 'r_dma_portability_self_serve'),
    'app_origin' => environment('APP_ORIGIN', $environment, 'https://delawer.hu'),
    'base_path' => rtrim(environment('APP_BASE_PATH', $environment, '/freecv'), '/'),
];
$route = trim((string) ($_GET['route'] ?? ''), '/');

if (isset($_SERVER['HTTP_ORIGIN']) && rtrim((string) $_SERVER['HTTP_ORIGIN'], '/') !== rtrim($config['app_origin'], '/')) {
    respondJson(403, ['error' => 'Origin not allowed']);
}

session_set_cookie_params([
    'lifetime' => 600,
    'path' => $config['base_path'] ?: '/',
    'secure' => true,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

foreach (($_SESSION['linkedin_imports'] ?? []) as $existingImportId => $existingImport) {
    if (!is_array($existingImport) || (int) ($existingImport['expires_at'] ?? 0) < time()) {
        unset($_SESSION['linkedin_imports'][$existingImportId]);
    }
}

if ($route === 'status' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    respondJson(200, [
        'configured' => $config['client_id'] !== '' && $config['client_secret'] !== '',
        'regionRequirement' => 'EEA or Switzerland',
        'scope' => $config['scope'],
    ]);
}

if ($route === 'auth' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($config['client_id'] === '' || $config['client_secret'] === '') {
        respondJson(503, ['error' => 'LinkedIn import is not configured']);
    }
    $state = bin2hex(random_bytes(24));
    $_SESSION['linkedin_oauth_state'] = $state;
    $url = 'https://www.linkedin.com/oauth/v2/authorization?' . http_build_query([
        'response_type' => 'code',
        'client_id' => $config['client_id'],
        'redirect_uri' => $config['redirect_uri'],
        'state' => $state,
        'scope' => $config['scope'],
    ], '', '&', PHP_QUERY_RFC3986);
    redirectTo($url);
}

if ($route === 'callback' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $baseUrl = $config['app_origin'] . $config['base_path'] . '/';
    $state = (string) ($_GET['state'] ?? '');
    $expectedState = (string) ($_SESSION['linkedin_oauth_state'] ?? '');
    unset($_SESSION['linkedin_oauth_state']);
    if ($state === '' || $expectedState === '' || !hash_equals($expectedState, $state)) {
        redirectTo($baseUrl . '?linkedinImportError=state');
    }
    if (isset($_GET['error'])) {
        redirectTo($baseUrl . '?linkedinImportError=' . rawurlencode((string) $_GET['error']));
    }
    $code = (string) ($_GET['code'] ?? '');
    if ($code === '') {
        redirectTo($baseUrl . '?linkedinImportError=missing_code');
    }

    try {
        $token = tokenExchange($code, $config);
        $snapshots = [];
        $warnings = [];
        foreach (DOMAINS as $domain) {
            try {
                array_push($snapshots, ...readDomain($token, $domain));
            } catch (Throwable $error) {
                $warnings[] = $domain . ': LinkedIn data was unavailable.';
            }
        }
        unset($token);
        $candidate = normalizeCandidate($snapshots);
        array_push($candidate['warnings'], ...$warnings);
        $candidate['status'] = candidateItemCount($candidate) > 0 ? 'ready' : 'pending';
        $importId = bin2hex(random_bytes(24));
        $_SESSION['linkedin_imports'][$importId] = [
            'candidate' => $candidate,
            'expires_at' => time() + 300,
        ];
        redirectTo($baseUrl . '?linkedinImport=' . rawurlencode($importId));
    } catch (Throwable) {
        redirectTo($baseUrl . '?linkedinImportError=server');
    }
}

if (str_starts_with($route, 'import/') && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $importId = substr($route, strlen('import/'));
    $entry = $_SESSION['linkedin_imports'][$importId] ?? null;
    unset($_SESSION['linkedin_imports'][$importId]);
    if (!is_array($entry) || (int) ($entry['expires_at'] ?? 0) < time()) {
        respondJson(410, ['error' => 'Import preview expired']);
    }
    respondJson(200, ['candidate' => $entry['candidate']]);
}

respondJson(404, ['error' => 'Not found']);
