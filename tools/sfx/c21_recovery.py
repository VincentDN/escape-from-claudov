"""Rebuild the level-adjusted C21 banks from the recovered ElevenLabs export."""
import argparse
import collections
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import build_sfx as encoder

FLOW = 'https://elevenlabs.io/app/flows/gOgAtO1tgojA3S1eBzX4'
SOURCE = 'elevenlabs-c21'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recovery', type=pathlib.Path)
    folder = parser.parse_args().recovery
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='C21 combat sound effects', auteur='ElevenLabs for Escape From Claudov',
                                     licence='ElevenLabs generated-output terms', url=FLOW,
                                     preuve='Generation IDs and original prompts in docs/audio/c21/manifest.json')
    takes = json.loads((folder / 'manifest.json').read_text(encoding='utf-8-sig'))
    if len({row['id'] for row in takes}) != 85 or len({row['cue'] for row in takes}) != 32:
        raise ValueError('Expected the complete recovery of 85 takes for 32 cues')
    counts = collections.Counter()
    metadata = collections.defaultdict(dict)
    entries = []
    for row in takes:
        cue = row['cue']
        pack = 'realism_fire' if cue.startswith('A') else 'realism_body'
        counts[cue] += 1
        key = f"c21_{cue.lower()}-{counts[cue]}"
        wav = folder / 'masters' / f"{cue}-{row['id']}.wav"
        out = encoder.OUT / pack
        rate, quality = encoder.enc_of(pack)
        encoder.encode(wav, out / (key + '.mp3'), rate, quality)
        metadata[pack][key] = encoder.meta_of(wav)
        entries.append(dict(id=key, pack=pack, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    for pack, samples in metadata.items():
        path = encoder.OUT / pack / 'meta.json'
        old = json.loads(path.read_text())['s'] if path.exists() else {}
        old.update(samples)
        path.write_text(json.dumps(dict(rate=48000, s=dict(sorted(old.items()))), separators=(',', ':')) + '\n')
    ledger['sons'] = [entry for entry in ledger['sons'] if entry['source'] != SOURCE] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
