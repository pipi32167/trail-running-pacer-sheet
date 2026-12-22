"""Race clock uses visible hour and minute selects that default to 07:00 local race time."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class RaceClock(HTMLParser):
    def __init__(self):
        super().__init__()
        self.advanced = False
        self.controls = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'details' and attrs.get('id') == 'advanced':
            self.advanced = True
        if attrs.get('id') in ('start-hour', 'start-minute'):
            self.controls[attrs['id']] = {'tag': tag, 'attrs': attrs, 'advanced': self.advanced, 'options': []}
        if tag == 'option' and self.controls:
            current = next((c for c in self.controls.values() if not c.get('closed')), None)
            if current is not None:
                current['options'].append({'value': attrs.get('value'), 'selected': 'selected' in attrs})

    def handle_endtag(self, tag):
        if tag == 'details':
            self.advanced = False
        if tag == 'select':
            for control in self.controls.values():
                if not control.get('closed'):
                    control['closed'] = True


class RaceClockTests(unittest.TestCase):
    def setUp(self):
        self.parser = RaceClock()
        self.parser.feed((ROOT / 'web/index.html').read_text())

    def test_race_start_hour_and_minute_are_visible_selects(self):
        self.assertEqual(set(self.parser.controls), {'start-hour', 'start-minute'})
        for name in ('start-hour', 'start-minute'):
            control = self.parser.controls[name]
            self.assertEqual(control['tag'], 'select', f'{name} must be a select')
            self.assertFalse(control['advanced'], f'{name} must be visible in the main form')
            self.assertNotIn('hidden', control['attrs'], f'{name} must not be hidden')
            self.assertNotIn('disabled', control['attrs'], f'{name} must not be disabled')
            self.assertEqual(control['attrs'].get('name'), name)
            self.assertEqual(control['attrs'].get('aria-labelledby'), 'start-label')
            self.assertEqual(control['attrs'].get('aria-describedby'), 'start-time-hint')

    def test_race_start_selects_default_to_seven(self):
        hour = self.parser.controls['start-hour']
        minute = self.parser.controls['start-minute']
        self.assertEqual([o['value'] for o in hour['options']], [f'{h:02d}' for h in range(24)])
        self.assertEqual([o['value'] for o in minute['options']], [f'{m:02d}' for m in range(60)])
        self.assertEqual([o['value'] for o in hour['options'] if o['selected']], ['07'])
        self.assertEqual([o['value'] for o in minute['options'] if o['selected']], ['00'])


if __name__ == '__main__':
    unittest.main()
