"""Synthetic checks only. The public sites are never visited by CI."""
import unittest

from public.score import classify, pages, read_rows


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
        services = {r['service'] for r in pages()}
        for row in read_rows('targets.tsv'):
            self.assertIn(row['service'], services)
            self.assertTrue(row['topic'] and row['phrase'])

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
