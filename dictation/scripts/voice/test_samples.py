# samples.py 의 손질 함수(쉼표 넣기, 두 번 읽기 글, 표 만들기) 시험입니다. VoiceStudio 는 필요 없습니다.
import unittest

import samples


class CommaWords(unittest.TestCase):
    def test_어절_사이에_쉼표(self):
        self.assertEqual(samples.comma_words('읽고 써요'), '읽고, 써요')

    def test_끝_문장부호는_그대로(self):
        self.assertEqual(samples.comma_words('꽃 위에 나비가 앉아요.'), '꽃, 위에, 나비가, 앉아요.')
        self.assertEqual(samples.comma_words('어디 가요?'), '어디, 가요?')

    def test_한_어절은_그대로(self):
        self.assertEqual(samples.comma_words('학교'), '학교')
        self.assertEqual(samples.comma_words('좋아요.'), '좋아요.')

    def test_여러_공백은_하나로(self):
        self.assertEqual(samples.comma_words('나무가  커요'), '나무가, 커요')


class TwiceText(unittest.TestCase):
    def test_문장부호가_없으면_마침표를_붙인다(self):
        self.assertEqual(samples.twice_text('학교'), '학교. 학교.')

    def test_문장부호가_있으면_그대로_잇는다(self):
        self.assertEqual(samples.twice_text('어디 가요?'), '어디 가요? 어디 가요?')
        self.assertEqual(samples.twice_text('닭을 잡아요.'), '닭을 잡아요. 닭을 잡아요.')


class Plan(unittest.TestCase):
    def test_방식_이름이_다섯(self):
        self.assertEqual([m for m in samples.METHODS],
                         ['plain', 'twice', 'slow_speed', 'slow_comma', 'slow_comma_norm'])

    def test_시험_글은_열하나(self):
        self.assertEqual(len(samples.TEST_TEXTS), 11)


class Html(unittest.TestCase):
    def test_성공_행은_오디오_플레이어(self):
        h = samples.render_index('제목', [{'name': 'a', 'label': '학교', 'method': 'plain', 'settings': 'speed 1.0',
                                           'file': 'a.mp3', 'long_pause': False, 'error': None}])
        self.assertIn('<audio controls', h)
        self.assertIn('src="a.mp3"', h)
        self.assertIn('학교', h)

    def test_실패_행은_까닭을_적는다(self):
        h = samples.render_index('제목', [{'name': 'a', 'label': '학교', 'method': 'twice', 'settings': '',
                                           'file': None, 'long_pause': None, 'error': '두 번 읽기를 나누지 못함'}])
        self.assertIn('실패: 두 번 읽기를 나누지 못함', h)
        self.assertNotIn('<audio', h)

    def test_글자는_이스케이프(self):
        h = samples.render_index('t', [{'name': 'a', 'label': '<b>', 'method': 'plain', 'settings': '',
                                        'file': None, 'long_pause': None, 'error': '<x>'}])
        self.assertNotIn('<b>', h)
        self.assertIn('&lt;b&gt;', h)

    def test_긴_쉼_표시(self):
        row = {'name': 'a', 'label': 'x', 'method': 'plain', 'settings': '', 'file': 'a.mp3', 'error': None}
        self.assertIn('긴 쉼 있음', samples.render_index('t', [dict(row, long_pause=True)]))
        self.assertIn('없음', samples.render_index('t', [dict(row, long_pause=False)]))


if __name__ == '__main__':
    unittest.main()
