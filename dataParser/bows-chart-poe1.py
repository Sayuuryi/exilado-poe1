# PoE1 bow chart for the "equipamentos-campanha" guide: physical DPS of each base (average damage x attack speed),
# from renderer/public/data/craft/Bows.json (poedb). Writes bows-chart.svg (pt) and bows-chart-en.svg (en).
# Run after npm run craft:data: python dataParser/bows-chart-poe1.py .
import json, sys

root = sys.argv[1]
data = json.load(open(f'{root}/renderer/public/data/craft/Bows.json', encoding='utf8'))
by = {b['name']: b for b in data['bases']}
PICK = ['Short Bow', 'Long Bow', 'Composite Bow', 'Recurve Bow', 'Bone Bow', 'Royal Bow', 'Death Bow', 'Decurve Bow', 'Sniper Bow', 'Thicket Bow', 'Citadel Bow']
GOOD = {'Short Bow', 'Long Bow', 'Royal Bow', 'Decurve Bow', 'Citadel Bow'}


def dps(b):
    p = {x.split(': ')[0]: x.split(': ')[1] for x in b['props']}
    lo, hi = map(int, p['Physical Damage'].split('-'))
    return (lo + hi) / 2 * float(p['Attacks per Second'])


rows = [(n, by[n]['lvl'], dps(by[n])) for n in PICK]
for n, l, d in rows:
    print(n, l, round(d))

T = {
    'pt': ('ARCOS: DANO FÍSICO POR SEGUNDO (ESTIMADO) POR NÍVEL', 'nível', 'Vale trocar', 'Pode pular',
           'Média do dano × velocidade de ataque, só da base. Números do poedb.tw.'),
    'en': ('BOWS: ESTIMATED PHYSICAL DAMAGE PER SECOND BY LEVEL', 'level', 'Worth the swap', 'Can skip',
           'Average damage × attack speed, base only. Numbers from poedb.tw.'),
}
for lang, (title, lvl, good, skip, foot) in T.items():
    W, H, base_y, top = 900, 410, 300, 70
    step, bw, x0 = 74, 60, 60
    mx = max(d for _, _, d in rows)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Segoe UI,Arial,sans-serif">',
           f'<rect width="{W}" height="{H}" rx="16" fill="#110d0a" stroke="#3a2d20"/>',
           f'<text x="30" y="36" font-size="15" fill="#c9a27a" letter-spacing="2">{title}</text>',
           f'<line x1="50" y1="{base_y}" x2="{W - 30}" y2="{base_y}" stroke="#3a2d20"/>']
    for i, (n, l, d) in enumerate(rows):
        x = x0 + i * (step + 2)
        h = (base_y - top) * d / mx
        on = n in GOOD
        fill, txt = ('#e39a5b', '#f4ebde') if on else ('#4a3d2f', '#a99b87')
        cx = x + bw / 2
        out.append(f'<rect x="{x}" y="{base_y - h:.1f}" width="{bw}" height="{h:.1f}" rx="6" fill="{fill}"/>')
        out.append(f'<text x="{cx}" y="{base_y - h - 8:.1f}" font-size="15" font-weight="700" fill="{txt}" text-anchor="middle">{round(d)}</text>')
        out.append(f'<text x="{cx}" y="322" font-size="12" fill="{txt}" text-anchor="middle">{n.replace(" Bow", "")}</text>')
        out.append(f'<text x="{cx}" y="340" font-size="11" fill="#7d6f5e" text-anchor="middle">{lvl} {l}</text>')
    out.append(f'<rect x="30" y="368" width="14" height="14" rx="3" fill="#e39a5b"/><text x="52" y="380" font-size="13" fill="#d6c8b2">{good}</text>')
    out.append(f'<rect x="180" y="368" width="14" height="14" rx="3" fill="#4a3d2f"/><text x="202" y="380" font-size="13" fill="#a99b87">{skip}</text>')
    out.append(f'<text x="{W - 30}" y="380" font-size="12" fill="#7d6f5e" text-anchor="end">{foot}</text>')
    out.append('</svg>')
    name = 'bows-chart.svg' if lang == 'pt' else 'bows-chart-en.svg'
    open(f'{root}/content/guides/equipamentos-campanha/{name}', 'w', encoding='utf8', newline='\n').write('\n'.join(out) + '\n')
