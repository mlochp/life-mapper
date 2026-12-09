"""Regenerates js/data.js from data/*.json so pages also work when opened from disk (file://).
GitHub Pages reads the JSON directly, so you only need this for local double-click testing."""
import json,pathlib
r=pathlib.Path(__file__).resolve().parent.parent
d={n:json.load(open(r/'data'/f'{n}.json')) for n in ['skill_tree','role_paths','role_meta','profiles']}
(r/'js'/'data.js').write_text('window.LM_DATA='+json.dumps(d)+';')
print('wrote js/data.js')
