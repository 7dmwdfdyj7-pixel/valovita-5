<?php
/**
 * VALOVITA v5 — submit-preorder.php
 * Çoklu ürün · JSON POST · Doğrulama · Mail
 */

header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Yöntem desteklenmiyor.']);
    exit;
}

/* ─── Veri al ─── */
$raw  = file_get_contents('php://input');
$json = json_decode($raw, true);

if ($json && is_array($json)) {
    $name     = trim($json['name']  ?? '');
    $email    = trim($json['email'] ?? '');
    $phone    = trim($json['phone'] ?? '');
    $products = $json['products']   ?? [];
} else {
    $name     = trim($_POST['name']  ?? '');
    $email    = trim($_POST['email'] ?? '');
    $phone    = trim($_POST['phone'] ?? '');
    $products = $_POST['products']   ?? [];
}

/* Ürünleri temiz diziye çevir */
if (!is_array($products)) {
    $products = array_map('trim', explode(',', (string)$products));
}
$products = array_values(array_filter(array_map('trim', $products)));

/* ─── Doğrulama ─── */
if (empty($products)) {
    echo json_encode(['success' => false, 'message' => 'Lütfen en az bir ürün seçiniz.']);
    exit;
}
if (mb_strlen($name, 'UTF-8') < 2) {
    echo json_encode(['success' => false, 'message' => 'Lütfen adınızı ve soyadınızı giriniz.']);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Geçerli bir e-posta adresi giriniz.']);
    exit;
}
if (!preg_match('/^[0-9]{10,}$/', $phone)) {
    echo json_encode(['success' => false, 'message' => 'Geçerli bir telefon numarası giriniz (sadece rakam, en az 10 hane).']);
    exit;
}

/* ─── Güvenlik ─── */
$safeName  = str_replace(["\r","\n"], '', htmlspecialchars($name,  ENT_QUOTES|ENT_HTML5, 'UTF-8'));
$safeEmail = str_replace(["\r","\n"], '', htmlspecialchars($email, ENT_QUOTES|ENT_HTML5, 'UTF-8'));
$safePhone = htmlspecialchars($phone, ENT_QUOTES|ENT_HTML5, 'UTF-8');

$safeProducts = array_map(function($p) {
    return str_replace(["\r","\n"], '', htmlspecialchars($p, ENT_QUOTES|ENT_HTML5, 'UTF-8'));
}, $products);

$productList = implode(', ', $safeProducts);

/* ─── Mail ─── */
$to      = 'melekmelek783@gmail.com';
$subject = '=?UTF-8?B?' . base64_encode('Yeni Ön Sipariş Talebi') . '?=';

$body  = "Yeni bir ön sipariş talebi alındı.\n";
$body .= str_repeat('─', 44) . "\n\n";
$body .= "Seçilen Ürün(ler) : {$productList}\n";
$body .= "Ad Soyad          : {$safeName}\n";
$body .= "E-posta           : {$safeEmail}\n";
$body .= "Telefon           : {$safePhone}\n\n";
$body .= str_repeat('─', 44) . "\n";
$body .= "VALOVITA Ön Sipariş Sistemi\n";

$headers  = "From: VALOVITA <noreply@valovita.com>\r\n";
$headers .= "Reply-To: {$safeEmail}\r\n";
$headers .= "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "Content-Transfer-Encoding: 8bit\r\n";

$sent = @mail($to, $subject, $body, $headers);

if ($sent) {
    echo json_encode(['success' => true, 'message' => 'Ön sipariş talebiniz başarıyla alındı.']);
} else {
    error_log('VALOVITA mail() başarısız: ' . $safeEmail);
    echo json_encode(['success' => false, 'message' => 'E-posta gönderilemedi. Lütfen daha sonra tekrar deneyiniz.']);
}
