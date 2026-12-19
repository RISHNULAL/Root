import 'package:flutter_test/flutter_test.dart';
import 'package:root_flutter/utils/youtube.dart';

void main() {
  test('parseYouTubeId handles watch, youtu.be, shorts and invalid URLs', () {
    expect(parseYouTubeId('https://www.youtube.com/watch?v=PRcm0z1E1g8'), 'PRcm0z1E1g8');
    expect(parseYouTubeId('https://youtu.be/Elimzt9l-fg'), 'Elimzt9l-fg');
    expect(parseYouTubeId('https://www.youtube.com/shorts/3jJePol_5aM'), '3jJePol_5aM');
    expect(parseYouTubeId('https://www.youtube-nocookie.com/embed/DCM4T7CLk-w'), 'DCM4T7CLk-w');
    expect(parseYouTubeId('https://example.com/video'), isNull);
  });
}
