"""Synthetic checks only. The public sites are never visited by CI."""
import unittest
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from public.score import classify, load, pages, read_rows


class PublicPolicyTest(unittest.TestCase):
    def setUp(self):
        self.target = {'topic': 'billing', 'phrase': 'renew every year'}
        self.data = {
            'status': 'scanned', 'title': 'Terms', 'visible': 'We renew every year.',
            'text': 'We renew every year.', 'topics': {'billing': ['You can cancel.']},
            'highlights': [{'id': 'billing', 'quote': 'You can cancel.'}]
        }

    def outcome(self):
        return classify(self.data, self.target)[0]

    def test_manifest(self):
        seen = set()
        for sample in ('pages', 'fresh', 'validation'):
            services = {r['service'] for r in pages(sample)}
            self.assertFalse(seen & services)
            seen.update(services)
            for row in read_rows('targets.tsv' if sample == 'pages' else sample+'-targets.tsv'):
                self.assertIn(row['service'], services)
                self.assertTrue(row['topic'] and row['phrase'])

    def test_paired_runs_share_only_the_source(self):
        row = {'service': 'Example', 'url': 'https://example.org'}
        with TemporaryDirectory() as tmp, patch('public.score.OUTPUT', Path(tmp)):
            folder = Path(tmp) / 'paired'
            folder.mkdir()
            path = folder / 'Example.json'
            path.write_text(json.dumps({**row, **self.data, 'before': {'status': 'no-document'}}))
            before, _ = load(row, paired=True, before=True)
            after, _ = load(row, paired=True)
            self.assertEqual(before['visible'], after['visible'])
            self.assertNotIn('text', before)
            self.assertEqual(classify(before,self.target)[0], 'no-document')
            self.assertEqual(classify(after,self.target)[0], 'label miss')
            self.assertEqual(load(row)[0]['status'], 'not run')
            path.write_text(json.dumps({**row, 'status':'page-changed'}))
            self.assertEqual(load(row, paired=True, before=True)[0]['status'], 'page-changed')

    def test_source_and_extraction_are_distinct(self):
        self.data['text'] = 'Terms'
        self.assertEqual(self.outcome(), 'omitted')
        self.data['status'] = 'no-document'
        self.assertEqual(self.outcome(), 'no-document')
        self.data['visible'] = 'A new version'
        self.assertEqual(self.outcome(), 'needs review')
        self.data['title'] = 'Security Measure'
        self.assertEqual(self.outcome(), 'challenge')
        self.data['status'] = 'timeout'
        self.assertEqual(self.outcome(), 'timeout')

    def test_phrase_and_label_must_match_together(self):
        self.data['highlights'].append({'id': 'access', 'quote': 'We renew every year.'})
        self.assertEqual(self.outcome(), 'label miss')
        self.data['topics']['billing'].append('We RENEW\nevery year.')
        self.assertEqual(self.outcome(), 'topic only')
        self.data['highlights'].append({'id': 'billing', 'quote': 'We renew every year.'})
        self.assertEqual(self.outcome(), 'top 3')
        self.data['highlights'].insert(0, {'id': 'ai', 'quote': 'AI'})
        self.assertEqual(self.outcome(), '4–12')

    def test_unreviewed_page_is_never_a_pass(self):
        self.assertEqual(classify(self.data, None)[0], 'needs review')
