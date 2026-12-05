"""Nomi delle strade sulla mappa."""
import collections

import numpy as np

LABEL_CHUNK, LABEL_GAP = 150, 70


# ---------- etichette ----------
def street_labels(buildings, chunk=LABEL_CHUNK, gap=LABEL_GAP):
    """Nome di ogni strada, a tratti lungo la strada (posizione ricavata dalle porte degli indirizzi)."""
    by = collections.defaultdict(list)
    for b in buildings:
        if b['c'] and not b['s'].endswith('_pier'):
            by[b['s']].append(b['c'])
    out = []
    for s, pts in by.items():
        P = np.array(pts, float)
        if len(P) >= 2:
            u = np.linalg.eigh(np.cov((P - P.mean(0)).T))[1][:, 1]
        else:
            u = np.array([1., 0.])
        t = (P - P.mean(0)) @ u
        order = np.argsort(t)
        P, t = P[order], t[order]
        groups = [[0]]
        for i in range(1, len(P)):
            if t[i] - t[i - 1] > gap or t[i] - t[groups[-1][0]] > chunk:
                groups.append([i])
            else:
                groups[-1].append(i)
        segs = []
        for g in groups:
            Q = P[g]
            d = np.linalg.eigh(np.cov((Q - Q.mean(0)).T))[1][:, 1] if len(Q) >= 2 and np.ptp(t[g]) > 25 else u
            segs.append((len(g), float(np.ptp(t[g])), Q.mean(0), d))
        main = max(range(len(segs)), key=lambda i: (segs[i][1], segs[i][0]))
        for i, (_, _, c, d) in enumerate(segs):
            ang = float(np.degrees(np.arctan2(-d[1], d[0])))
            ang = ang - 180 if ang > 90 else ang + 180 if ang <= -90 else ang
            out.append([s, round(float(c[0])), round(float(c[1])), round(ang, 1), 0 if i == main else 1])
    return out


def add_game_labels(labels, game_labels):
    """Strade senza indirizzi: si usa l'etichetta che il gioco mette sulla strada."""
    have = {x[0] for x in labels}
    for l in game_labels:
        if l['s'] not in have:
            labels.append([l['s'], round(l['x']), round(l['z']), -90.0 if l['up'][0] else 0.0, 0])
            have.add(l['s'])
    return labels
