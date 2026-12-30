import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';

// Only the bundled town page can use this bridge. No arbitrary URLs or redirects.
Future<String> familyRequest(String message, {bool recall = false}) async {
  final request = jsonDecode(message) as Map<String, dynamic>;
  final parts = (request['invite'] as String).split('|');
  if (parts.length != 4 ||
      !RegExp(r'^[a-zA-Z0-9-]+\.local$').hasMatch(parts.first) ||
      !RegExp(r'^[0-9a-f]{64}$').hasMatch(parts[2]) ||
      !RegExp(r'^[0-9a-f]{48}$').hasMatch(parts[3])) {
    throw const FormatException();
  }
  final body = jsonEncode(request['body']);
  if (body.length > (recall ? 100000 : 2048)) throw const FormatException();
  for (final host in [parts[1], parts[0]]) {
    if (host == parts[1] &&
        (!RegExp(r'^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)')
                .hasMatch(host) ||
            InternetAddress.tryParse(host) == null)) {
      continue;
    }
    final client = HttpClient(context: SecurityContext(withTrustedRoots: false))
      ..findProxy = ((_) => 'DIRECT')
      ..connectionTimeout = const Duration(seconds: 3)
      ..badCertificateCallback = (cert, h, p) =>
          sha256.convert(cert.der).toString() == parts[2];
    try {
      final req = await client
          .postUrl(Uri.https('$host:39461', recall ? '/recall' : '/town'))
          .timeout(Duration(seconds: recall ? 18 : 4));
      req.followRedirects = false;
      req.headers.set('Authorization', 'Bearer ${parts[3]}');
      req.write(body);
      final reply = await req.close().timeout(
        Duration(seconds: recall ? 18 : 4),
      );
      if (reply.statusCode != 200) throw const HttpException('pair');
      return await utf8.decoder
          .bind(reply)
          .join()
          .timeout(Duration(seconds: recall ? 18 : 4));
    } on Exception {
      if (host == parts.first) rethrow;
    } finally {
      client.close(force: true);
    }
  }
  throw const HttpException('offline');
}
